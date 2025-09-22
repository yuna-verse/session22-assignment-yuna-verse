import React, { useEffect, useRef, useState } from "react";
import app from "./firebaseConfig";
import {
    getFirestore,
    collection,
    addDoc,
    serverTimestamp,
} from "firebase/firestore";

const db = getFirestore(app);
const col = collection(db, "messages");

export default function App() {
    const [nick, setNick] = useState("");
    const [text, setText] = useState("");
    const [items, setItems] = useState([]);
    const [events, setEvents] = useState(0);

    const esRef = useRef(null);

    // 1) 메시지 전송 (Firestore write) — 기존 그대로
    function sendMessage() {
        const who = (nick || "익명").trim();
        const body = (text || "").trim();
        if (!body) return;

        addDoc(col, {
            nick: who,
            text: body,
            createdAt: serverTimestamp(),
        }).then(() => setText(""));
    }

    // 2) SSE 연결 열기/닫기
    function start() {
        stop();
        const url = import.meta.env.VITE_SSE_URL;
        if (!url) {
            alert("VITE_SSE_URL이 .env에 설정되어야 합니다.");
            return;
        }
        const es = new EventSource(url);
        esRef.current = es;

        es.onopen = () => {
            // console.log('SSE open');
        };
        es.onerror = () => {
            // console.warn('SSE error');
        };
        es.onmessage = (e) => {
            try {
                const m = JSON.parse(e.data); // { id, nick, text, ts }
                setItems((prev) => {
                    // 이미 같은 id가 있는지 확인
                    if (m.id && prev.some((item) => item.id === m.id)) {
                        return prev; // 중복이면 추가하지 않음
                    }
                    return [...prev, m].slice(-200);
                });
                setEvents((n) => n + 1);
            } catch {
                // console.log('RAW', e.data);
            }
        };
    }

    function stop() {
        if (esRef.current) {
            esRef.current.close();
            esRef.current = null;
        }
    }

    // 언마운트 시 정리
    useEffect(() => () => stop(), []);

    // 연결 상태를 더 자세히 표시하는 함수 추가
    function getConnectionStatus() {
        if (!esRef.current) return "OFF";
        switch (esRef.current.readyState) {
            case 0:
                return "CONNECTING";
            case 1:
                return "OPEN";
            case 2:
                return "CLOSED";
            default:
                return "UNKNOWN";
        }
    }

    return (
        <div
            style={{
                fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial",
                padding: 24,
                maxWidth: 800,
                margin: "0 auto",
            }}
        >
            <h2>가장 쉬운 SSE 데모 (CRA + Firebase Functions)</h2>
            <p style={{ color: "#666" }}>
                <b>Start</b>를 누르면 <code>text/event-stream</code> 연결을{" "}
                <b>1개</b>만 열어둡니다.
                <br />
                Polling과 달리 주기적 GET이 없고, <b>
                    새 메시지가 생길 때만
                </b>{" "}
                즉시 내려옵니다.
            </p>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <input
                    placeholder="닉네임"
                    value={nick}
                    onChange={(e) => setNick(e.target.value)}
                    style={{
                        padding: 10,
                        border: "1px solid #ccc",
                        borderRadius: 8,
                    }}
                />
                <input
                    placeholder="메시지"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    style={{
                        flex: 1,
                        padding: 10,
                        border: "1px solid #ccc",
                        borderRadius: 8,
                    }}
                />
                <button
                    onClick={sendMessage}
                    style={{ padding: "10px 14px", borderRadius: 8 }}
                >
                    전송
                </button>
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <button onClick={start} style={{ padding: "8px 12px" }}>
                    Start
                </button>
                <button onClick={stop} style={{ padding: "8px 12px" }}>
                    Stop
                </button>
                <div style={{ marginLeft: 12, color: "#333" }}>
                    SSE 이벤트 수신: <b>{events}</b> &nbsp;·&nbsp; 연결:{" "}
                    <b
                        style={{
                            color:
                                getConnectionStatus() === "OPEN"
                                    ? "green"
                                    : "red",
                        }}
                    >
                        {getConnectionStatus()}
                    </b>
                </div>
            </div>

            <div
                style={{
                    border: "1px solid #ddd",
                    borderRadius: 10,
                    padding: 12,
                    height: "50vh",
                    overflow: "auto",
                }}
            >
                {items.map((m, index) => (
                    <p
                        key={m.id ? `${m.id}-${index}` : `${m.ts}-${index}`}
                        style={{ margin: "6px 0" }}
                    >
                        <b>[{m.nick || "익명"}]</b> {m.text}
                        {m.ts && (
                            <span
                                style={{
                                    color: "#888",
                                    fontSize: 12,
                                    marginLeft: 6,
                                }}
                            >
                                {new Date(m.ts).toLocaleTimeString()}
                            </span>
                        )}
                    </p>
                ))}
            </div>

            <div style={{ marginTop: 8, color: "#777", fontSize: 13 }}>
                <b>Network 탭 비교 포인트</b>: Polling 시엔 2초마다{" "}
                <code>get</code>이 늘어나지만,
                <br />
                지금은 <code>/sse</code>로 열린 <b>요청 1개만</b> Pending 상태로
                유지되고 이벤트 때만 데이터가 옵니다.
            </div>
        </div>
    );
}
