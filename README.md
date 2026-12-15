# HalluciTrace

**Build with GraftCode · PS11 · AI Agents & MCP**

Review AI-generated claims against a known source. Every decision includes a tool trace and can be exported as JSON. The built-in corpus is a selection of excerpts from the participant guide supplied for this event, with Markdown removed. Paste a different reference to audit other topics. Use one checkable claim per line.

## Gemini configuration

Use Google AI Studio to create a Gemini API key. In .env set GC_PROJECT_KEY and GEMINI_API_KEY, leaving GEMINI_MODEL=gemini-3.1-flash-lite. No separate OpenAI key is needed. The server uses Google’s chat compatibility endpoint. Use public test data only. Google may use free-tier inputs and outputs for product improvement. Paid projects can incur charges. See [pricing](https://ai.google.dev/gemini-api/docs/pricing).

## Windows quick start

Extract the entire ZIP. Choose one mode at a time. Both use http://127.0.0.1:4311.

- **Local.cmd** runs with Node.js 22+ alone. Try the preloaded claims. Close the console before switching modes. This mode directly calls the receiver with deterministic rules and uses no model or MCP.
- **Start.cmd** opens a local .env file on the first run. Add a project key from [Graftcode Portal](https://portal.graftcode.com/) and an API key from [Gemini](https://aistudio.google.com/apikey). Save and run Start.cmd again. Use Docker Desktop with Linux containers, internet access and a Google AI Studio project with available quota. The first build downloads Node, the MCP SDK and Gateway. The model can be changed in .env to another compatible Gemini model supporting function calls and JSON mode.
- Refresh the connection button until it reads Graftcode MCP. Hover over it to inspect the discovered methods. Run an audit and expand the tool traces. Stop.cmd shuts down both containers.

On other platforms copy .env.example to .env, fill both keys and run `docker compose up --build`. For local mode run `node server.js`.

## How the live path works

```mermaid
flowchart TD
    UI[Browser] --> A[Node audit agent]
    A -->|Discover and call tools| G[Graftcode Gateway /mcp]
    G --> B[Evidence static methods]
    A <-->|Choose actions and evaluate results| L[Gemini]
    B -->|Ranked passages or calculation| G
    G -->|MCP results| A
    A -->|Cited verdicts| UI
```

Gateway loads backend/package.json and exposes the public static methods of Evidence. No handwritten MCP server or per-method HTTP routes are used. The app uses the official MCP SDK with Streamable HTTP. It reads tools/list, normalizes discovered names for model compatibility and forwards selected calls with the original names and schemas. The model picks actions, then reviews numbered results. The server resolves citations against actual tool results. A missing evidence ID for a decisive verdict produces Unverified. Evidence matching does not guarantee that the model interpreted a passage correctly.

- searchGuide ranks selected rules by keyword overlap.
- searchDocument ranks lines of pasted text. The agent substitutes the original reference for the REFERENCE placeholder. Only use non-sensitive material.
- calculate evaluates basic decimal expressions with +, -, *, / and parentheses. No code evaluation. Floating-point arithmetic is rounded to 12 significant digits. Use simple examples, avoid precision-sensitive calculations.

The app limits input to six claims of 500 characters each and 8,000 reference characters. Each live claim can use two Gemini requests against your quota. No public web search, DOI lookup, automatic claim splitting or persistent account storage is included. Reports contain excerpts and should be reviewed before sharing.

## Judge walkthrough

1. Open [Vision](http://127.0.0.1:8040/GV) and locate Evidence. Try calculate with (120 + 30) * 2. Check that it returns 300.
2. Open the dashboard in live mode. Load the example. Expected outcomes in order are Contradicted, Supported, Contradicted and Unverified. Inspect the repository requirement and the calculator trace.
3. Select My own reference text. Enter "The lab closes at 6 pm." as the reference and "The lab closes at 8 pm." as the claim. In live mode check that the agent cites line 1 and corrects the time. Local mode only supports exact line matches for custom references.
4. Export the evidence report. Show the Gateway logs alongside the trace. Stop the gateway with `docker compose stop gateway` and refresh the connection to demonstrate that live mode fails closed. Restore it with `docker compose start gateway`.

## Tests and troubleshooting

Run `node test.js` with port 4311 free, Node 22+ and MCP_URL unset. Includes local HTTP requests and simulated MCP/model tests. A live walkthrough is still needed after adding credentials.

Use `docker compose ps` and `docker compose logs --tail 50` for startup issues. Keep logs private. Check that 4311 and 8040 are free. Gateway runs at http://gateway/mcp inside Compose and http://127.0.0.1:8040/mcp on the host. If the dashboard reports Gemini HTTP 400, 401 or 403, check your API key. For 429 check your quota or rate limit. Never expose these unauthenticated local services publicly. The project key identifies the gateway. It is not per-user access control.

## Build with GraftCode · PS11

The live walkthrough covered all three tools. The sample audit returned two contradicted claims, one supported claim and one unverified claim. A separate custom reference test identified a closing time of 6 pm when the claim said 8 pm. Model outputs can vary.

#BuildWithGraftCode

[Gateway JavaScript setup](https://docs.graftcode.com/quick-start/expose-mcp/javascript) · [Gateway CLI](https://docs.graftcode.com/reference/gateway-cli-reference)
