import { WebSocketServer, WebSocket } from "ws";

const PORT = 8080;
const wss = new WebSocketServer({ port: PORT });

// 투표 데이터 저장
const votes = {
    야구: 0,
    농구: 0,
    하키: 0,
    럭비: 0,
    축구: 0,
};

// 모든 클라이언트에게 투표 결과 전송
function broadcastVotes() {
    const message = JSON.stringify({
        type: "voteUpdate",
        votes: votes,
    });

    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

wss.on("connection", (ws) => {
    console.log("새 클라이언트 연결됨");

    // 새 클라이언트에게 현재 투표 결과 전송
    ws.send(
        JSON.stringify({
            type: "voteUpdate",
            votes: votes,
        })
    );

    ws.on("message", (data) => {
        try {
            const message = JSON.parse(data.toString());
            console.log("메시지 받음:", message);

            if (message.type === "vote" && message.sport) {
                // 투표 처리
                if (votes.hasOwnProperty(message.sport)) {
                    votes[message.sport]++;
                    console.log(
                        `${message.sport} 투표: ${votes[message.sport]}표`
                    );

                    // 모든 클라이언트에게 업데이트된 투표 결과 전송
                    broadcastVotes();
                }
            }
        } catch (error) {
            console.error("메시지 파싱 오류:", error);
        }
    });

    ws.on("close", () => {
        console.log("클라이언트 연결 종료됨");
    });
});

console.log(`✅ 투표 웹소켓 서버: ws://0.0.0.0:${PORT}`);
