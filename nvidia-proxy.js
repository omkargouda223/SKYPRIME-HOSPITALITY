const http = require('http');
const https = require('https');

// Your NVIDIA API Key
const NVIDIA_API_KEY = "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";
const NVIDIA_HOST = "integrate.api.nvidia.com";
const NVIDIA_PATH = "/v1/chat/completions";

const server = http.createServer((req, res) => {
    console.log(`\n[Proxy] Received request from Claude Code: ${req.url}`);

    if (req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const anthropicReq = JSON.parse(body);
                console.log(`[Proxy] Translating Anthropic prompt to NVIDIA format...`);

                // Map Anthropic format to OpenAI format
                const openaiMessages = anthropicReq.messages.map(msg => ({
                    role: msg.role,
                    content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
                }));

                // Cleaned payload without unsupported extra_body parameters
                const nvidiaPayload = JSON.stringify({
                    model: "z-ai/glm-5.2",
                    messages: openaiMessages,
                    temperature: anthropicReq.temperature || 0.7,
                    top_p: anthropicReq.top_p || 1,
                    max_tokens: anthropicReq.max_tokens || 4096,
                    stream: false
                });

                console.log(`[Proxy] Forwarding to NVIDIA servers...`);

                const options = {
                    hostname: NVIDIA_HOST,
                    path: NVIDIA_PATH,
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(nvidiaPayload)
                    }
                };

                const nvidiaReq = https.request(options, (nvidiaRes) => {
                    let nvidiaBody = '';
                    nvidiaRes.on('data', chunk => nvidiaBody += chunk);
                    nvidiaRes.on('end', () => {
                        console.log(`[Proxy] Received response from NVIDIA (Status: ${nvidiaRes.statusCode})`);

                        if (nvidiaRes.statusCode !== 200) {
                            console.error(`[Proxy] NVIDIA Error: ${nvidiaBody}`);
                            res.writeHead(nvidiaRes.statusCode, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ error: nvidiaBody }));
                            return;
                        }

                        const data = JSON.parse(nvidiaBody);
                        const replyContent = data.choices?.[0]?.message?.content || '';
                        const msgId = `msg_${Date.now()}`;

                        console.log(`[Proxy] Streaming answer back to Claude Code...`);

                        // Stream events back to Claude Code
                        res.writeHead(200, {
                            'Content-Type': 'text/event-stream',
                            'Cache-Control': 'no-cache',
                            'Connection': 'keep-alive',
                        });

                        res.write(`event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { id: msgId, type: "message", role: "assistant", content: [], model: "z-ai/glm-5.2", stop_reason: null, stop_sequence: null } })}\n\n`);
                        res.write(`event: content_block_start\ndata: ${JSON.stringify({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } })}\n\n`);
                        res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: replyContent } })}\n\n`);
                        res.write(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: 0 })}\n\n`);
                        res.write(`event: message_delta\ndata: ${JSON.stringify({ type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null } })}\n\n`);
                        res.write(`event: message_stop\ndata: ${JSON.stringify({ type: "message_stop" })}\n\n`);
                        res.end();

                        console.log(`[Proxy] Success!`);
                    });
                });

                nvidiaReq.on('error', (e) => {
                    console.error(`[Proxy] Network Error: ${e.message}`);
                    res.writeHead(500);
                    res.end();
                });

                nvidiaReq.write(nvidiaPayload);
                nvidiaReq.end();

            } catch (err) {
                console.error(`[Proxy] Internal Script Error: ${err.message}`);
                res.writeHead(500);
                res.end();
            }
        });
    } else {
        res.writeHead(404);
        res.end();
    }
});

server.listen(4000, () => {
    console.log("NVIDIA Native Proxy running on http://localhost:4000");
});