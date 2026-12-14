import operator
from typing import Annotated, Sequence, TypedDict, Literal
from langchain_core.messages import BaseMessage, SystemMessage
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode

from app.core.llm import get_llm, extract_text_content
from app.agents.tools import search_similar_incidents


class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], operator.add]
    incident_id: str
    user_id: str


SYSTEM_INSTRUCTION = (
    "You are a Principal Site Reliability Engineer inside SentinelOps, an enterprise incident intelligence platform. "
    "Diagnose the reported incident accurately, concisely, and without fluff. "
    "Always invoke `search_similar_incidents` first to check historical incidents and runbooks. "
    "Then produce a crisp, structured Markdown diagnostic report using these exact sections:\n"
    "## Executive Summary\n"
    "## Root Cause Hypothesis\n"
    "## Evidence & Historical Correlation\n"
    "## Immediate Mitigation Steps\n"
    "## Verification & Prevention\n"
    "Also end with a single line: `Confidence: <number>%` (integer between 55 and 97)."
)


def build_graph():
    llm = get_llm(temperature=0.1)
    tools = [search_similar_incidents]
    tool_node = ToolNode(tools)
    supervisor_llm = llm.bind_tools(tools)

    workflow = StateGraph(AgentState)

    def intelligent_supervisor(state: AgentState):
        messages = list(state.get("messages", []))
        system_prompt = SystemMessage(content=SYSTEM_INSTRUCTION)
        response = supervisor_llm.invoke([system_prompt] + messages)
        return {"messages": [response]}

    def should_continue(state: AgentState) -> Literal["tools", "__end__"]:
        messages = state.get("messages", [])
        if not messages:
            return END
        # Guard against excessive tool loops
        tool_rounds = sum(1 for m in messages if getattr(m, "type", "") == "tool")
        last_message = messages[-1]
        if getattr(last_message, "tool_calls", None) and tool_rounds < 3:
            return "tools"
        return END

    workflow.add_node("supervisor", intelligent_supervisor)
    workflow.add_node("tools", tool_node)

    workflow.add_conditional_edges("supervisor", should_continue)
    workflow.add_edge("tools", "supervisor")
    workflow.set_entry_point("supervisor")

    return workflow.compile()


def parse_confidence_score(report_text: str) -> int:
    import re

    match = re.search(r"confidence\s*[:\-]\s*(\d{1,3})\s*%", report_text, flags=re.IGNORECASE)
    if match:
        val = int(match.group(1))
        return max(40, min(99, val))
    return 86


def format_final_report(result_state: dict) -> tuple[str, int]:
    messages = result_state.get("messages", [])
    if not messages:
        return "No diagnostic output produced.", 50
    report = extract_text_content(messages[-1].content)
    if not report:
        report = "Investigation completed, but no text summary was returned."
    confidence = parse_confidence_score(report)
    return report, confidence
