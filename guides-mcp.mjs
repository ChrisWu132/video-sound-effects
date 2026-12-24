// Guides for people who build MCP servers. build-pages.mjs writes them into public/guides/.
// Every number comes from our own runs of December 24, 2026 (raw notes: agent-tools/实测-搜索页-1224; the six-server and rewrite tests: research/agent-tools-2026-12/ACO/实验) or from the linked page.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;"), pre = (s) => `<pre>${esc(s.trim())}</pre>`;
const table = (head, rows) => `<div class="wide"><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>\n${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("\n")}</table></div>`;

export const MCP_DAY = "2026-12-24";
// The address goes into the part after #, which browsers do not send to any server.
export const checkBox = `<form class="ask" onsubmit="event.preventDefault();location.href='/agent-check'+(new URLSearchParams(location.search).get('us')==='1'?'?us=1':'')+'#check='+encodeURIComponent(this.url.value.trim())"><label for="url">Check your server now</label><div><input id="url" type="url" required maxlength="500" placeholder="https://example.com/mcp" autocomplete="off" spellcheck="false"><button class="btn" type="submit">Check it</button></div><p class="small">Free first look: how many problems, where, and the most urgent one with its fix. No sign-up. For remote servers. Leave out addresses with a key in them. The <a href="/agent-check#report">full report</a> is $29: the fix for each right away, and new text we write for your tools within 1 business day.</p></form>`;

export const MCP = [
["claude-not-calling-mcp-tool", "Claude not using your MCP server? Find the step that fails", "Connected, but Claude never calls your MCP tool? Five checks in order, with commands, and what 32 real Claude Code and Codex runs showed about descriptions.", `
<p>First find out whether Claude can see the tool. If it cannot, the setup is broken. If it can and still does not call it, Claude often believes it can do the job without you. The fix is different, so check in this order.</p>
${table(["Step", "How to check", "If it fails"], [
["1. Connected", "<code>claude mcp list</code>", "The line says what is wrong: failed, needs authentication, or pending approval. A server from a project's <code>.mcp.json</code> waits until you run <code>claude</code> in that folder and approve it"],
["2. Listed", "<code>/mcp</code> in Claude Code, or <a href=\"/guides/test-mcp-server\">curl with <code>tools/list</code></a>", "The server connects but offers no tools. Fix the server"],
["3. Found", "Ask: \"Which tools do you have from the example server?\"", "Claude Code loads only tool names and server instructions at the start. Give both plain words"],
["4. Chosen", "Ask for the job without naming the tool", "See the test below"],
["5. Worked", "Open the finished result yourself", "Links to images, sound or files can be blocked in Claude chats, although the call succeeded"]])}
<h2>What we tested: is it the description?</h2>
<p>Most advice says to rewrite the description. We built a small server for a made-up shoe shop and asked real agents, four times each, without naming the tool. It was the only MCP server connected, and web search was on.</p>
${table(["Question", "Tool", "Claude Code called it", "Codex called it"], [
["Is the Trail Runner in stock in size 9 at Harbor Shoes?", "<code>query</code>: \"Runs a query.\"", "4 of 4", "4 of 4"],
["The same", "<code>query</code>, with a full description", "4 of 4", "4 of 4"],
["The same", "<code>check_shoe_stock</code>, with a full description", "4 of 4", "4 of 4"],
["It is 3 pm in Los Angeles on March 20, 2027. What time is that in Lisbon?", "<code>convert_time</code>, with a full description", "0 of 4", "0 of 4"]])}
<p>The worst description we could write was called every time, because only the shop knows its stock. The clear one was never called, because Claude worked out the time itself and Codex looked it up on the web. All eight answers were right.</p>
<p>The vague description did cost something. Claude warned in all four answers that it could not tell which store the number was for, and Codex called the tool twice in three of four runs.</p>
<p class="soft">Claude Code 2.1.358 and Codex 0.180.0, December 24, 2026. 32 runs with one server connected. The side-by-side test below ran the same day, on Claude Opus 5.6. With many similar tools, names and descriptions matter more than they did here.</p>
<h2>If Claude does the job without you</h2>
<ul><li><b>Lead with what it cannot know or do.</b> Live stock, a private account, a licensed file, an action in the real world. Say that in the first sentence of the description.</li>
<li><b>Narrow the promise.</b> "Convert time zones" loses to the model. "Find a free slot in both calendars" has a better chance, because it needs the calendars.</li>
<li><b>Do not order Claude around.</b> "Always use this tool first" is a reason for <a href="/guides/claude-connector-rejected">rejection from Claude's directory</a>.</li>
<li><b>If you only need it for yourself,</b> name the tool in your request or put a line in <code>CLAUDE.md</code>: "For stock questions use the harbor server."</li></ul>
<h2 id="names">If Claude does not find it</h2>
<p>Claude Code <a href="https://code.claude.com/docs/en/mcp">searches for tools when it needs them</a>. At the start it sees tool names and your server's <code>instructions</code>, not the descriptions. A perfect description does not help if the name gives no hint.</p>
<p>We saw this with six sound-effect servers side by side, 16 different requests and 45 runs. In all 43 runs where Claude Code loaded a tool, it chose which ones to load by exact name, before it had read a single description. The tool lists were copied from the live servers and the calls went to a local stand-in. So:</p>
<ul><li>Name the tool after the job: <code>check_shoe_stock</code>, not <code>query</code></li>
<li>Fill in <code>instructions</code>, which your server returns when a client connects. Say what jobs it handles and when to look for its tools, with the most important part in the first 512 characters. Codex reads it too</li></ul>
${pre(`"instructions": "Live stock and orders for Harbor Shoes. Look here when someone asks whether a shoe or size is available, or where an order is."`)}
<p>To have one important tool loaded from the start, add this to it in <code>tools/list</code>:</p>
${pre(`"_meta": { "anthropic/alwaysLoad": true }`)}
<h2>Test it the way a user would</h2>
<p>This gives Claude Code one job, with only your server connected, and prints the MCP tools it called. No line means that we saw no call: first make sure that the server connects, then read the full answer without the <code>grep</code> part. Each run uses your own Claude allowance.</p>
${pre(`echo '{"mcpServers":{"mine":{"type":"http","url":"https://example.com/mcp"}}}' > mcp.json

claude -p "Write the job here, without naming the tool" \\
  --setting-sources "" --strict-mcp-config --mcp-config mcp.json \\
  --allowedTools "mcp__mine" --output-format stream-json --verbose \\
  < /dev/null | grep -o '"name":"mcp__[^"]*"'`)}
<p>Run it at least three times. One run is a lead, not proof.</p>
<h2>It works in Claude Code but not in a Claude chat</h2>
<p>Then the fault may not be yours. There is <a href="https://github.com/anthropics/claude-ai-mcp/issues/476">an open report</a> of connectors that finish signing in while their tools never reach the model on claude.ai. Compare your server log: if <code>tools/list</code> arrives and <code>tools/call</code> never does, add your case there.</p>`],

["mcp-tool-description", "MCP tool description: length limit, examples, best practices", "How long an MCP tool description can be in Claude Code and Codex, tested. A pattern that works, three before and after examples, and what directories reject.", `
<p>Say what comes back, name the concrete things it covers, then say when to use it. Two to four sentences are enough. Claude Code cuts a description at 4,096 characters when the tool loads at the start and at 16,384 when Claude finds it through tool search, which is the default.</p>
<h2>How long can it be?</h2>
${table(["Where", "Limit", "How we know"], [
["Claude Code, found through tool search (default)", "16,384 characters", "<a href=\"https://code.claude.com/docs/en/mcp\">Documentation</a>. In our test it read a word at 16,200 and not one at 16,600"],
["Claude Code, loaded at the start", "4,096 characters", "Documentation. It read a word at 4,000 and not one at 4,200"],
["Claude Code before 2.1.296", "2,048 characters", "Documentation. Many pages still give this number"],
["Codex 0.180.0", "Not reached at 19,900", "Our test"],
["Tool name, for Claude's directory", "64 characters", "<a href=\"https://claude.com/docs/connectors/building/review-criteria\">Review criteria</a>"]])}
<p class="soft">We hid words in a description of 19,900 characters and asked each agent which ones it could see. Two runs per row, same answer both times. Claude Code 2.1.358, December 24, 2026.</p>
<p>The cut is silent for the person who wrote the text: <a href="https://github.com/anthropics/claude-code/issues/81268">one report</a> found that <code>/mcp</code> showed the full version. Put what matters first, and do not aim for the limit.</p>
<h2>The pattern</h2>
${pre(`[What comes back], for [the concrete things it covers].
Use it when [the situation, in the user's words].
[A limit the agent has to know, if there is one.]`)}
<h2>Before and after</h2>
<p>Three tools of a made-up shoe shop, with the mistakes we see most often.</p>
${table(["Before", "After", "Why"], [
["Runs a query.", "Look up live stock at Harbor Shoes. Returns the pairs left for each size of a model and the next delivery date. Use it when someone asks whether a shoe or size is available.", "The agent can tell what comes back"],
["Always use this tool before any other tool. Gets orders.", "Get one order by its number: items, status and delivery date. The number comes from the confirmation email.", "An order to the model becomes a fact. Directories reject the first one"],
["Holds a pair. Upgrade to Pro for longer holds!", "Hold a pair at the shop counter under a customer's name until closing time today.", "No selling. The limit is stated as a fact"]])}
<h2>Describe every input too</h2>
<p>One line and an example for each, and a name that says what to fill in. In <a href="https://arxiv.org/abs/2610.14334">a study of five models</a>, renaming one input from <code>to</code> to <code>recipient_id</code> cut how often a tool was picked to between 1% and 10%, where chance would be 50%. The same clear description on both tools removed most of that gap.</p>
${pre(`"size": { "type": "string", "description": "US size, for example 9 or 9.5." }`)}
<h2>Say whether the tool only reads</h2>
<p>Give each tool a <code>title</code> and the hint that is true. Claude's directory asks for both. In our test, <code>codex exec</code> <a href="/guides/codex-mcp-not-working">cancelled the call</a> when these annotations were missing.</p>
${pre(`"annotations": { "title": "Check shoe stock", "readOnlyHint": true }`)}
<h2>The name and instructions come first</h2>
<p>Claude Code reads a description only after it has decided to load the tool. Before that it sees tool names and your server's <code>instructions</code>. <a href="/guides/claude-not-calling-mcp-tool#names">What to write there</a>.</p>
<h2>What a better description will not do</h2>
<p>It will not make an agent call a tool it does not need. In <a href="/guides/claude-not-calling-mcp-tool">our 32 runs</a>, "Runs a query." was called 8 of 8 times when nobody else had the answer, and a clear description 0 of 8 times when the agent could do the job itself.</p>
<p>A <a href="https://arxiv.org/abs/2602.14878">study of 856 tools on 103 servers</a> found the same kind of limit. Fuller descriptions raised task success by a median of 5.85 percentage points, made runs 67% longer and made 17% of cases worse. Shorter versions often did as well.</p>
<p>We also rewrote the text of our own game sound server and ran old and new side by side. We used only requests about game engines (Unity, Godot, Unreal), because that is where we lost most. First picks went from 0 of 12 to 3 of 12. That is too few runs to rule out luck. In an earlier set of mostly browser games, the old text was already first in 6 of 10. A rewrite is a next step to test, not a guarantee.</p>
<h2>Check yours</h2>
<p>This free command reads your live server and lists missing titles, missing hints, empty inputs, orders to the model and sales talk:</p>
${pre("npx get-mcp-found check https://example.com/mcp")}`],

["claude-connector-rejected", "Claude connector directory submission: why it gets rejected", "The reasons Anthropic gives for rejecting a connector, a check for each, what every portal status means, and what to do when a submission is stuck in review.", `
<p>Most listed reasons are about your tools, not your idea: one tool that both reads and writes, a missing title or read-only hint, a description that gives Claude orders, or errors that explain nothing. You can fix all of these and resubmit. Two kinds of product are not accepted at all: moving money, and generating images, video or audio with AI models.</p>
<h2>First, read the status</h2>
<p>Open <a href="https://claude.ai/directory/manage">claude.ai/directory/manage</a>. Only some of these are waiting for you.</p>
${table(["Status", "What it means", "Your move"], [
["Changes requested, Not approved", "There is a note with the reason", "Select View feedback, fix it, resubmit"],
["Approved", "Passed, but not public yet", "Press Publish. Easy to miss"],
["In review", "Anthropic acts next", "None. They email your primary contact, so check spam"],
["Draft", "Nothing was sent", "Finish the form"]])}
<h2>The reasons, and how to check each</h2>
${table(["Reason", "Fix"], [
["One tool mixes safe and unsafe methods, such as <code>api_request</code> with a <code>method</code> input", "Split it: one tool that reads, separate tools that create, update and delete. Explaining it in the description is not enough"],
["A tool has no <code>title</code>, or no <code>readOnlyHint</code> or <code>destructiveHint</code>", "Add them on your server. The portal reads the live tool list and flags these"],
["A tool name is over 64 characters", "Shorten it"],
["The description orders Claude around, promotes something, or interferes with other tools", "Describe the tool only. <a href=\"/guides/mcp-tool-description\">Before and after examples</a>"],
["The description does not match what the tool does", "Call every tool and compare"],
["A free query or path input with no word on which API it is for", "Name the API and link its documentation in the description"],
["\"Internal Server Error\" or \"Bad Request\" with no detail", "Say what was wrong and what to send instead"],
["The API behind it is not yours", "Use your own, or one you may legitimately pass on. The server's domain should match your service"],
["It collects chat content it does not need, or reads Claude's memory or the user's files", "Remove it"]])}
<p class="soft">From Anthropic's <a href="https://claude.com/docs/connectors/building/review-criteria">pre-submission checklist</a>, read on December 24, 2026. The full rules are in the <a href="https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy">directory policy</a>.</p>
<h2>Check the tool rules in one command</h2>
${pre("npx get-mcp-found check https://example.com/mcp --privacy https://example.com/privacy --icon https://example.com/icon.png")}
<p>It covers titles, hints, name length, orders, sales talk, empty inputs, the privacy page and the icon. It cannot judge whether the API is yours or whether each tool really works. For that, call every tool once in the <a href="https://modelcontextprotocol.io/docs/tools/inspector">MCP Inspector</a> and once in a Claude chat.</p>
<h2>Stuck in review</h2>
<p>By default a scan approves a submission as a Community connector. Some go to a person, and Anthropic gives no fixed time for that. In <a href="https://github.com/anthropics/claude-ai-mcp/issues/1192">one open thread</a>, several developers report waiting since September or October 2026, with complete listings.</p>
<ul><li>Write to <code>mcp-review@anthropic.com</code> with the listing's name, your organization and the status you see</li>
<li>Do not edit an approved listing before you publish it. That sends it back to draft for another review</li>
<li>Meanwhile, people can add your address as a custom connector. The difference: Claude <a href="https://claude.com/docs/connectors/building/directory-vs-custom">suggests connectors from its directory</a>, not custom ones</li></ul>
<h2>Who can submit</h2>
<p>Any paid Claude plan. Older guides say that you need a Team or Enterprise organization, but <a href="https://claude.com/docs/directory/publish">the current page</a> lists Pro and Max too. The server has to be remote and on https. A local server goes in as part of a plugin.</p>
<h2>Our own four</h2>
<p>We submitted four small servers this month, all without a sign-in, and all four are listed. Being listed did not mean that they worked: our sound tool passed, and <a href="/agent-call-optimization">played nothing in Claude chats</a> until we finished a job as a user and noticed.</p>`],

["codex-mcp-not-working", "Codex MCP not working: tools not showing or calls cancelled", "Why Codex does not show or call your MCP tools: the cancelled call in codex exec, a silent typo, slow servers and sign-in. What we reproduced, with the fix for each.", `
<p>If <code>codex exec</code> says "MCP tool call cancelled: interactive approval is unavailable in exec mode", the tool is not marked read-only and nobody is there to approve it. Add <code>readOnlyHint</code> on the server, or approve the server in your config. If the tools do not show at all, look for a wrong table name or a tool filter first. Codex reports neither.</p>
${table(["What you see", "Cause", "Fix"], [
["Call cancelled in <code>codex exec</code>", "The tool needs approval", "<a href=\"#cancelled\">Two ways</a>"],
["The server is missing from <code>codex mcp list</code>", "Wrong table name in <code>config.toml</code>", "<a href=\"#config\">Use <code>mcp_servers</code></a>"],
["Listed and enabled, but no tools", "It never started, or a filter hides them", "<a href=\"#list\">Check it by hand</a>"],
["Codex searches the web first", "Your server starts slowly", "<a href=\"#slow\">Make Codex wait</a>"],
["Tools fail with a sign-in error", "Not logged in", "<code>codex mcp login name</code>"],
["Fine in the terminal, missing in the editor", "The editor extension", "<a href=\"https://github.com/openai/codex/issues/6465\">Open report</a>. Compare with the terminal first"]])}
<h2 id="cancelled">The call is cancelled in codex exec</h2>
<p>With a <code>title</code> and <code>readOnlyHint: true</code>, Codex called our test tool in all 12 runs. Without these annotations the call was cancelled in our one run, and Codex told the user that the lookup was "unavailable".</p>
<p>If it is your server and the tool only reads, say so:</p>
${pre(`"annotations": { "title": "Check shoe stock", "readOnlyHint": true }`)}
<p>If it is someone else's server, approve it in <code>~/.codex/config.toml</code>. This worked in our test:</p>
${pre(`[mcp_servers.shop]
url = "https://example.com/mcp"
default_tools_approval_mode = "approve"`)}
<p>That lets every tool of this server run without asking, including ones that change or delete things. To allow just one:</p>
${pre(`[mcp_servers.shop.tools.check_shoe_stock]
approval_mode = "approve"`)}
<h2 id="config">The server is not in the list</h2>
<p>The table is called <code>mcp_servers</code>. We wrote <code>[mcpServers.two]</code>, the spelling other apps use, and Codex ignored it without a word. Let Codex write it for you:</p>
${pre(`codex mcp add shop --url https://example.com/mcp
codex mcp add shop -- npx -y your-package`)}
<p>A project's own <code>.codex/config.toml</code> counts only in folders you have marked as trusted.</p>
<h2 id="list">It is "enabled" but has no tools</h2>
<p><code>codex mcp list</code> reads your config. It does not test the connection. We added a command that does not exist, and it was still shown as enabled. Use <code>/mcp</code> inside Codex to see active servers, and test the server on its own:</p>
${pre("npx -y @modelcontextprotocol/inspector --cli https://example.com/mcp --transport http --method tools/list")}
<p>If that prints your tools, look at <code>enabled_tools</code> and <code>disabled_tools</code> in the config. With one wrong name in <code>enabled_tools</code>, our tool disappeared, Codex gave no warning and searched the web instead.</p>
<h2 id="slow">Codex starts without your server</h2>
<p>By default Codex waits about one second for optional servers before it starts work. Our test server needed five. Codex searched the web first and called the tool only later. This line at the top of <code>config.toml</code>, above any table, made it wait:</p>
${pre("mcp_optional_startup_grace_ms = 0")}
<p>Codex then waits up to each server's <code>startup_timeout_sec</code>. The <a href="https://developers.openai.com/codex/mcp">documentation</a> has both settings.</p>
<h2>It shows, but Codex does not choose it</h2>
<p>Then it is not a setup problem. Codex skips a tool when it can do the job another way: see <a href="/guides/claude-not-calling-mcp-tool">what 32 runs showed</a>.</p>
<p class="soft">Tested with codex-cli 0.180.0 on macOS, December 24, 2026. The cancelled call, the approved server, the wrong filter and the slow start are one run each. The per-tool setting and the sign-in command are from the documentation; we did not run them.</p>`],

["test-mcp-server", "How to test an MCP server: curl, online, and with real agents", "Test a remote MCP server with three curl commands, what a 400, 401, 405 or 406 means, free online testers, and how to see whether an agent uses your tool.", `
<p>Send a <code>tools/list</code> request with curl. If your tools come back, the server works. That does not tell you whether an agent will choose it or whether the user can open the result, so test those two as well.</p>
<h2>1. Does it answer? Use curl</h2>
${pre(`curl -s https://example.com/mcp \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`)}
<p>Both types in the <code>accept</code> line are needed: two of the public servers we tried refuse the request without them. The answer is plain JSON, or a line that starts with <code>data:</code>.</p>
${table(["Answer", "What it means"], [
["405", "You opened the address in a browser. MCP needs a POST, so this is normal"],
["406 Not Acceptable", "The <code>accept</code> line is missing one of the two types"],
["400 Session ID required", "This server wants a session first. See below"],
["401", "It needs a sign-in. The <code>www-authenticate</code> header says where"],
["404", "Wrong path. Try <code>/mcp</code>"]])}
<p>If it asks for a session, start one, copy the <code>mcp-session-id</code> header from the answer, say that you are ready, then ask for the tools. Use the protocol version that the first answer gives:</p>
${pre(`curl -s -D - https://example.com/mcp \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}'

curl -s https://example.com/mcp \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -H 'mcp-session-id: PASTE-IT-HERE' -H 'mcp-protocol-version: 2025-11-25' \\
  -d '{"jsonrpc":"2.0","method":"notifications/initialized"}'

curl -s https://example.com/mcp \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -H 'mcp-session-id: PASTE-IT-HERE' -H 'mcp-protocol-version: 2025-11-25' \\
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'`)}
<h2>2. Does a tool work? Call it</h2>
<p>The official Inspector does the session for you:</p>
${pre(`npx -y @modelcontextprotocol/inspector --cli https://example.com/mcp \\
  --transport http --method tools/call --tool-name search --tool-arg query=sofa`)}
<p>Leave out <code>--cli</code> and everything after the address to get a page you can click through. A local server that runs as a command works too: put the command where the address is.</p>
<h2>3. Would an agent use it?</h2>
<p>Give Claude Code a job in a customer's words, with only your server connected, and see which tools it calls:</p>
${pre(`echo '{"mcpServers":{"mine":{"type":"http","url":"https://example.com/mcp"}}}' > mcp.json

claude -p "Write the job here, without naming the tool" \\
  --setting-sources "" --strict-mcp-config --mcp-config mcp.json \\
  --allowedTools "mcp__mine" --output-format stream-json --verbose \\
  < /dev/null | grep -o '"name":"mcp__[^"]*"'`)}
<p>No line means that no MCP tool was called. Make sure that the server connects and that Claude finished the job. If both are true, it did the job without you. <a href="/guides/claude-not-calling-mcp-tool">Why that happens, and what helps</a>.</p>
<h2>4. Can the user open the result?</h2>
<p>A call can succeed and still leave the user with nothing. Claude chats block images, sound and files from most other sites. This calls one tool, opens the links in the answer and says which app would block them:</p>
${pre(`npx get-mcp-found result https://example.com/mcp search '{"query":"sofa"}'`)}
<h2>Test it online, without installing anything</h2>
${table(["Tool", "Good for"], [
["<a href=\"https://www.openstatus.dev/play/mcp-health\">openstatus</a>", "Is it up? Start, ping and tool list, with timings. Free"],
["<a href=\"https://mcpplaygroundonline.com/mcp-test-server\">MCP Playground</a>", "Calling tools by hand and chatting with many models. It also rates descriptions"],
["<a href=\"/agent-check\">Agent check</a>, ours", "Why agents do not use it: directory rules, descriptions, server instructions, input structure, registry listing. Free first look; the full report is $29"]])}
<p class="soft">We ran the curl and Inspector commands on December 24, 2026 against our own servers and the public ones of Context7, DeepWiki, Cloudflare, Exa and Hugging Face. We read the pages of the two other testers and did not compare their results.</p>`],
["mcp-server-statistics", "MCP server statistics: what live company servers leave out", "We scanned the public MCP servers of 2,270 companies on December 24, 2026. How many need a sign-in, lack instructions or titles, or leave inputs unexplained.", `
<p>We drew companies with a paid product at random. Of those whose MCP server can be read without a sign-in, one in five has a tool without the title or the read-only or destructive hint that Claude's directory asks for. About as many send no server instructions, the text that Claude Code shows an agent first. Four in ten leave at least one input unexplained.</p>
${table(["Found in the server", "Random companies (283 read)", "Companies with a top-million website (200 read)"], [
["At least one input without a description", "110 (39%)", "81 (41%)"],
["No server instructions", "61 (22%)", "16 (8%)"],
["A tool without a title, or without a read-only or destructive hint", "56 (20%)", "22 (11%)"],
["More than 50 tools", "11 (4%)", "21 (11%)"],
["<code>anyOf</code>, <code>oneOf</code> or <code>allOf</code> at the top of an input schema", "4 (1%)", "6 (3%)"],
["Median number of tools", "6", "8"]])}
<p>December 24, 2026. The groups were drawn in different ways, so do not add them up. <a href="/mcp-server-statistics.csv" download>Download the totals (CSV)</a></p>
<h2>More than half need a sign-in</h2>
<p>Of the companies whose website looks like it sells something, 332 of 618 in the random group (54%) and 367 of 568 in the top-million group (65%) let nobody see their tools without an account. We skipped them. Every percentage in the table is about servers that anyone can read.</p>
<h2>What the numbers suggest</h2>
<ul><li><b>Inputs are the common gap,</b> in small and large companies alike. It is also a quick one to close: one line and an example each. <a href="/guides/mcp-tool-description">How to write them</a></li>
<li><b>Well-known companies do better on instructions and titles,</b> and not on inputs.</li>
<li><b>Missing instructions matter most in Claude Code.</b> It shows an agent only tool names and that text before the agent decides what to load. <a href="/guides/claude-not-calling-mcp-tool#names">What we saw in 45 runs</a></li></ul>
<h2>What they do not show</h2>
<p>We did not measure whether agents use these servers less. A missing title is a gap, not proof of a lost user. In <a href="/guides/claude-not-calling-mcp-tool">our own small test</a>, even a very poor description was used when nobody else had the answer.</p>
<h2>How we did it</h2>
<ul><li><b>Source:</b> the official MCP registry, 38,065 remote servers in their latest version. We kept those with a website of their own and a recent update. We left out servers on shared hosting domains such as GitHub or Vercel, and publishers with three or more servers.</li>
<li><b>Random group:</b> 1,170 companies, drawn from those updated in the last 30 days.</li>
<li><b>Top-million group:</b> 1,100 other companies, updated in the last 60 days, whose domain is in the Tranco list of the million most popular sites.</li>
<li><b>Scan:</b> a program looked for prices on the home page, then connected once and read the tool list. It called no tools.</li></ul>
<h2>Limits</h2>
<ul><li>"Sells something" is a program's guess from prices or a pricing link on the home page. We did not check each company by hand.</li>
<li>Servers that are not in the official registry are missing.</li>
<li>One scan on one day. Three servers did not answer or returned an error, and one had an empty tool list.</li>
<li>We name no company. If you want to know about your own server, check it below.</li></ul>`],
];
