import React, { useEffect, useRef, useState } from "react";

export default function App() {
    const [votes, setVotes] = useState({
        야구: 0,
        농구: 0,
        하키: 0,
        럭비: 0,
        축구: 0,
    });
    const [connectionStatus, setConnectionStatus] = useState("연결 안됨");

    const wsRef = useRef(null);

    // 웹소켓 연결
    function connectWebSocket() {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            return;
        }

        const ws = new WebSocket("ws://localhost:8080");
        wsRef.current = ws;

        ws.onopen = function () {
            setConnectionStatus("연결됨");
        };

        ws.onclose = function () {
            setConnectionStatus("연결 끊김");
        };

        ws.onerror = function () {
            setConnectionStatus("연결 오류");
        };

        ws.onmessage = function (e) {
            try {
                const data = JSON.parse(e.data);
                if (data.type === "voteUpdate") {
                    setVotes(data.votes);
                }
            } catch (error) {
                console.error("메시지 파싱 오류:", error);
            }
        };
    }

    // 투표 함수
    function voteForSport(sport) {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            return;
        }

        const message = {
            type: "vote",
            sport: sport,
        };

        wsRef.current.send(JSON.stringify(message));
    }

    // 컴포넌트 마운트 시 웹소켓 연결
    useEffect(() => {
        connectWebSocket();

        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, []);

    // 총 투표 수 계산
    const totalVotes = Object.values(votes).reduce(
        (sum, count) => sum + count,
        0
    );

    return (
        <div
            style={{
                fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial",
                padding: 24,
                maxWidth: 1000,
                margin: "0 auto",
                backgroundColor: "#ffe6e6",
                minHeight: "100vh",
            }}
        >
            <h1
                style={{
                    textAlign: "center",
                    color: "#8B0000",
                    marginBottom: 30,
                    fontSize: "2.5rem",
                    fontWeight: "bold",
                    textShadow: "2px 2px 4px rgba(0,0,0,0.1)",
                }}
            >
                🔥 실시간 고연전 승부예측
            </h1>

            <div
                style={{
                    textAlign: "center",
                    marginBottom: 30,
                    padding: "15px",
                    backgroundColor:
                        connectionStatus === "연결됨" ? "#ffcccc" : "#ffb3b3",
                    borderRadius: "12px",
                    color: "#8B0000",
                    fontWeight: "bold",
                    fontSize: "1.1rem",
                    border: "2px solid #ff6666",
                }}
            >
                상태: {connectionStatus} | 총 투표 수: {totalVotes}
            </div>

            {/* 투표 버튼들 - 횡으로 배치 */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    gap: 15,
                    marginBottom: 40,
                    flexWrap: "wrap",
                }}
            >
                {Object.keys(votes).map((sport) => (
                    <button
                        key={sport}
                        onClick={() => voteForSport(sport)}
                        style={{
                            padding: "25px 35px",
                            fontSize: "20px",
                            fontWeight: "bold",
                            border: "none",
                            borderRadius: "15px",
                            backgroundColor: "#dc3545",
                            color: "white",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                            boxShadow: "0 6px 12px rgba(220, 53, 69, 0.3)",
                            minWidth: "120px",
                        }}
                        onMouseOver={(e) => {
                            e.target.style.backgroundColor = "#c82333";
                            e.target.style.transform = "translateY(-3px)";
                            e.target.style.boxShadow =
                                "0 8px 16px rgba(220, 53, 69, 0.4)";
                        }}
                        onMouseOut={(e) => {
                            e.target.style.backgroundColor = "#dc3545";
                            e.target.style.transform = "translateY(0)";
                            e.target.style.boxShadow =
                                "0 6px 12px rgba(220, 53, 69, 0.3)";
                        }}
                    >
                        {sport}
                    </button>
                ))}
            </div>

            {/* 투표 결과 */}
            <div
                style={{
                    backgroundColor: "white",
                    padding: "25px",
                    borderRadius: "15px",
                    boxShadow: "0 8px 20px rgba(220, 53, 69, 0.15)",
                    border: "2px solid #ff6666",
                }}
            >
                <h2
                    style={{
                        textAlign: "center",
                        marginBottom: 25,
                        color: "#8B0000",
                        fontSize: "1.8rem",
                        fontWeight: "bold",
                    }}
                >
                    📊 실시간 승부예측 결과
                </h2>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 20,
                    }}
                >
                    {Object.entries(votes).map(([sport, count]) => {
                        const percentage =
                            totalVotes > 0 ? (count / totalVotes) * 100 : 0;
                        return (
                            <div key={sport} style={{ marginBottom: 15 }}>
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        marginBottom: 8,
                                    }}
                                >
                                    <span
                                        style={{
                                            fontWeight: "bold",
                                            fontSize: "18px",
                                            color: "#8B0000",
                                        }}
                                    >
                                        {sport}
                                    </span>
                                    <span
                                        style={{
                                            fontWeight: "bold",
                                            color: "#dc3545",
                                            fontSize: "18px",
                                        }}
                                    >
                                        {count}표
                                    </span>
                                </div>
                                <div
                                    style={{
                                        width: "100%",
                                        height: "25px",
                                        backgroundColor: "#ffe6e6",
                                        borderRadius: "12px",
                                        overflow: "hidden",
                                        border: "1px solid #ffcccc",
                                    }}
                                >
                                    <div
                                        style={{
                                            width: `${percentage}%`,
                                            height: "100%",
                                            backgroundColor: "#dc3545",
                                            transition: "width 0.5s ease",
                                            borderRadius: "12px",
                                        }}
                                    ></div>
                                </div>
                                <div
                                    style={{
                                        textAlign: "right",
                                        fontSize: "16px",
                                        color: "#8B0000",
                                        marginTop: 5,
                                        fontWeight: "bold",
                                    }}
                                >
                                    {percentage.toFixed(1)}%
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
