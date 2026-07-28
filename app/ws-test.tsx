import { useRef, useState } from "react";
import { Button, ScrollView, Text, View } from "react-native";

//线上用wss://
const WS_URL = "ws://10.0.2.2:8080/ws/location";

export default function WebSocketTestScreen() {
    //不刷新UI,用useRef
  const wsRef = useRef<WebSocket | null>(null);
  //log 是展示在页面上的，UI用useState
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (text: string) => {
    //set 时间 + 日志
    setLogs((previous) => [`${new Date().toLocaleTimeString()} ${text}`, ...previous]);
  };

  const connect = () => {
    addLog(`连接中: ${WS_URL}`);

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    //onopen= 连接成功
    ws.onopen = () => {
      addLog("连接成功");

      ws.send(
        JSON.stringify({
          type: "ping",
          message: "hello from app",
          timestamp: Date.now(),
        }),
      );
    };

    ws.onmessage = (event) => {
      addLog(`收到消息: ${event.data}`);
    };

    ws.onerror = (event) => {
      addLog(`连接错误: ${JSON.stringify(event)}`);
    };

    ws.onclose = (event) => {
      addLog(`连接关闭: code=${event.code}, reason=${event.reason || "无"}`);
      wsRef.current = null;
    };
  };

  const sendLocation = () => {
    const ws = wsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      addLog("WebSocket 还没连接成功");
      return;
    }

    ws.send(
      JSON.stringify({
        type: "location:update",
        dogId: "test-dog-id",
        lat: 40.4168,
        lng: -3.7038,
        accuracy: 10,
        timestamp: Date.now(),
      }),
    );

    addLog("已发送测试定位");
  };

  const close = () => {
    wsRef.current?.close();
    wsRef.current = null;
    addLog("手动关闭连接");
  };

  return (
    <View style={{ flex: 1, padding: 24, gap: 12 }}>
      <Button title="连接 WebSocket" onPress={connect} />
      <Button title="发送测试定位" onPress={sendLocation} />
      <Button title="关闭连接" onPress={close} />

      <ScrollView style={{ marginTop: 16 }}>
        {logs.map((log, index) => (
          <Text key={`${log}-${index}`} style={{ marginBottom: 8 }}>
            {log}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}