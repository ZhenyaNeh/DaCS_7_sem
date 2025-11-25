import dgram, { Socket } from "dgram";
import readline from "readline";
import { config, ConfigType } from "./appConfig";

class TimeClient {
  socket: Socket;
  serverPort: number;
  serverAddress: string;

  constructor() {
    this.socket = dgram.createSocket("udp4");
    this.serverPort = 5555;
    this.serverAddress = config.proxy; // Адрес прокси-сервера
    // this.serverAddress = "127.0.0.1"; // Адрес прокси-сервера

    this.setupSocket();
    this.setupInterface();
  }

  setupSocket() {
    this.socket.on("message", (msg) => {
      const response = msg.toString();
      console.log(`[КЛИЕНТ] Получен ответ: ${response}`);
    });

    this.socket.on("listening", () => {
      const address = this.socket.address();
      console.log(`[КЛИЕНТ] Клиент готов к отправке запросов`);
    });

    this.socket.bind();
  }

  setupInterface() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log("\n=== КЛИЕНТ ЗАПРОСА ВРЕМЕНИ ===");
    console.log('Введите "time" для получения времени или "quit" для выхода\n');

    rl.on("line", (input) => {
      if (input.toLowerCase() === "time") {
        this.sendTimeRequest();
      } else if (input.toLowerCase() === "quit") {
        console.log("Завершение работы...");
        rl.close();
        process.exit(0);
      } else {
        console.log('Неизвестная команда. Используйте "time" или "quit"');
      }
    });
  }

  sendTimeRequest() {
    const message = Buffer.from("TIME_REQUEST");

    this.socket.send(message, this.serverPort, this.serverAddress, (err) => {
      if (err) {
        console.error("[КЛИЕНТ] Ошибка отправки запроса:", err);
      } else {
        console.log("[КЛИЕНТ] Запрос времени отправлен");
      }
    });
  }
}

new TimeClient();
