"""Read-only MCP exercise for the Python SDK 1.x. Test with --test."""
import asyncio
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.server.fastmcp import FastMCP
from pydantic import AnyUrl

app = FastMCP("Build desk")
BUILDS = {42: ("passed", "ok"), 43: ("failed", "Missing fixture")}


def lookup(build_id: int) -> tuple[str, str]:
    if build_id not in BUILDS:
        raise ValueError("Build unavailable")
    return BUILDS[build_id]


@app.tool()
def get_build(build_id: int) -> str:
    """Read the status of a synthetic build by ID."""
    return lookup(build_id)[0]


@app.tool()
def get_summary(build_id: int) -> str:
    """Read the public test summary for a synthetic build."""
    return lookup(build_id)[1]


@app.resource("desk://policy/builds")
def policy() -> str:
    """State the scope of the demo data."""
    return "Read-only synthetic builds. Never restart a job."


async def smoke_test():
    cfg = StdioServerParameters(command=sys.executable, args=[str(Path(__file__).resolve())])
    async with stdio_client(cfg) as (rx, tx):
        async with ClientSession(rx, tx) as client:
            await client.initialize()
            listing = await client.list_tools()
            assert {tool.name for tool in listing.tools} == {"get_build", "get_summary"}
            for name, value in [("get_build", "failed"), ("get_summary", "Missing fixture")]:
                result = await client.call_tool(name, {"build_id": 43})
                assert not result.isError and result.content[0].text == value
            result = await client.call_tool("get_build", {"build_id": 404})
            assert result.isError
            resource = await client.read_resource(AnyUrl("desk://policy/builds"))
            assert "Read-only" in resource.contents[0].text
    print("MCP checks passed")


if __name__ == "__main__":
    if "--test" in sys.argv:
        asyncio.run(smoke_test())
    else:
        app.run(transport="stdio")
