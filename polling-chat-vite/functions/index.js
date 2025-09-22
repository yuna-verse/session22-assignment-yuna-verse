// functions/index.js
const functions = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

try {
    admin.app();
} catch {
    admin.initializeApp();
}
const db = admin.firestore();

/**
 * /sse : Firestore messages 컬렉션의 "새로 추가"되는 문서를
 *        text/event-stream 으로 즉시 전송(서버→클라 단방향)
 */
exports.sse = functions.onRequest((req, res) => {
    // CORS & 스트림 헤더
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders && res.flushHeaders();

    const sent = new Set(); // 중복 전송 방지(간단)

    // createdAt 오름차순 스트림
    const q = db.collection("messages").orderBy("createdAt", "asc");
    const unsubscribe = q.onSnapshot(
        (snap) => {
            snap.docChanges().forEach((ch) => {
                if (ch.type !== "added") return;
                const id = ch.doc.id;
                if (sent.has(id)) return;
                sent.add(id);

                const v = ch.doc.data() || {};
                const ts = v.createdAt?.toMillis
                    ? v.createdAt.toMillis()
                    : Date.now();
                const payload = {
                    id,
                    nick: v.nick || "익명",
                    text: v.text || "",
                    ts,
                };
                // 표준 SSE 포맷: data: ...\n\n
                res.write(`data: ${JSON.stringify(payload)}\n\n`);
            });
        },
        (err) => {
            res.write(
                `data: ${JSON.stringify({
                    nick: "SSE",
                    text: String(err),
                    ts: Date.now(),
                })}\n\n`
            );
        }
    );

    // 클라이언트 연결 종료 시 구독 해제
    req.on("close", () => {
        try {
            unsubscribe();
        } catch (_) {}
        try {
            res.end();
        } catch (_) {}
    });
});
