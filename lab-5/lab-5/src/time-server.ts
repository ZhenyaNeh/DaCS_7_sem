import dgram, { RemoteInfo, Socket } from "dgram";
import fs from "fs";
import path from "path";
import { config, ConfigType } from "./appConfig";

class TimeServer {
  serverIp: string;
  port: number;
  socket: Socket;
  config: ConfigType;
  isCoordinator: boolean;
  electionInProgress: boolean;

  constructor(serverIp: string) {
    this.serverIp = serverIp;
    this.port = 5555;
    this.socket = dgram.createSocket("udp4");
    this.config = this.loadConfig();
    this.isCoordinator = false;
    this.electionInProgress = false;

    this.setupSocket();
    this.startHealthChecks();
  }

  loadConfig() {
    return config;
  }

  setupSocket() {
    this.socket.on("message", (msg, rinfo) => {
      const message = msg.toString();
      console.log(
        `[${this.serverIp}] Получено сообщение от ${rinfo.address}:${rinfo.port}: ${message}`
      );

      if (message === "TIME_REQUEST") {
        this.handleTimeRequest(rinfo);
      } else if (message === "HEALTH_CHECK") {
        this.handleHealthCheck(rinfo);
      } else if (message.startsWith("ELECTION")) {
        this.handleElection(message, rinfo);
      } else if (message.startsWith("COORDINATOR")) {
        this.handleCoordinator(message, rinfo);
      } else if (message === "OK") {
        this.handleOk(rinfo);
      }
    });

    this.socket.on("listening", () => {
      const address = this.socket.address();
      console.log(
        `[${this.serverIp}] Сервер времени запущен на ${address.address}:${address.port}`
      );

      // При старте проверяем, являемся ли мы координатором
      if (this.serverIp === this.config.coordinator) {
        this.becomeCoordinator();
      }
    });

    this.socket.bind(this.port, this.serverIp);
  }

  getCurrentTime() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");

    return `${day}${month}${year}:${hours}:${minutes}:${seconds}`;
  }

  handleTimeRequest(rinfo: RemoteInfo) {
    if (this.isCoordinator) {
      const time = this.getCurrentTime();
      this.sendMessage(time, rinfo.address, rinfo.port);
      console.log(`[${this.serverIp}] Отправлено время клиенту: ${time}`);
    } else {
      // Перенаправляем запрос координатору
      this.sendMessage("NOT_COORDINATOR", rinfo.address, rinfo.port);
    }
  }

  handleHealthCheck(rinfo: RemoteInfo) {
    if (this.isCoordinator) {
      this.sendMessage("ALIVE", rinfo.address, rinfo.port);
    }
  }

  handleElection(message: string, rinfo: RemoteInfo) {
    const [_, senderIp] = message.split(":");

    // Отвечаем OK если наш IP больше чем у отправителя
    if (this.compareIps(this.serverIp, senderIp) > 0) {
      this.sendMessage("OK", rinfo.address, rinfo.port);
      console.log(`[${this.serverIp}] Ответил OK на выборы от ${senderIp}`);

      // Запускаем свои выборы
      if (!this.electionInProgress) {
        this.startElection();
      }
    }
  }

  handleCoordinator(message: string, rinfo: RemoteInfo) {
    const [_, coordinatorIp] = message.split(":");
    this.config.coordinator = coordinatorIp;
    this.isCoordinator = this.serverIp === coordinatorIp;
    // this.saveConfig();

    console.log(`[${this.serverIp}] Новый координатор: ${coordinatorIp}`);
    this.electionInProgress = false;
  }

  handleOk(rinfo: RemoteInfo) {
    console.log(
      `[${this.serverIp}] Получен OK от ${rinfo.address}, прекращаю выборы`
    );
    this.electionInProgress = false;
  }

  startElection() {
    this.electionInProgress = true;
    console.log(`[${this.serverIp}] Начинаю выборы нового координатора`);

    const higherServers = this.config.servers.filter(
      (server) => this.compareIps(server, this.serverIp) > 0
    );

    let responses = 0;
    let timeout;

    if (higherServers.length === 0) {
      // Нет серверов с большим IP - становимся координатором
      this.becomeCoordinator();
      return;
    }

    // Отправляем сообщения о выборах всем серверам с большим IP
    higherServers.forEach((server) => {
      this.sendMessage(`ELECTION:${this.serverIp}`, server, this.port);
    });

    // Ждем ответы
    timeout = setTimeout(() => {
      if (responses === 0) {
        // Никто не ответил - становимся координатором
        this.becomeCoordinator();
      }
    }, this.config.electionTimeout);

    // Слушаем ответы
    const responseHandler = (msg: string, rinfo: RemoteInfo) => {
      if (msg.toString() === "OK" && higherServers.includes(rinfo.address)) {
        responses++;
        clearTimeout(timeout);
        this.electionInProgress = false;
        this.socket.removeListener("message", responseHandler);
      }
    };

    this.socket.on("message", responseHandler);
  }

  becomeCoordinator() {
    this.isCoordinator = true;
    this.config.coordinator = this.serverIp;
    // this.saveConfig();
    this.electionInProgress = false;

    console.log(`[${this.serverIp}] 🎉 Стал новым координатором!`);

    // Оповещаем все серверы
    this.config.servers.forEach((server) => {
      if (server !== this.serverIp) {
        this.sendMessage(`COORDINATOR:${this.serverIp}`, server, this.port);
      }
    });

    //оповещаем прокси
    this.sendMessage(`COORDINATOR:${this.serverIp}`, this.config.proxy, this.port);
  }

  compareIps(ip1: string, ip2: string) {
    const parts1 = ip1.split(".").map(Number);
    const parts2 = ip2.split(".").map(Number);

    for (let i = 0; i < 4; i++) {
      if (parts1[i] !== parts2[i]) {
        return parts1[i] - parts2[i];
      }
    }
    return 0;
  }

  startHealthChecks() {
    setInterval(() => {
      if (!this.isCoordinator && this.config.coordinator) {
        this.checkCoordinatorHealth();
      }
    }, this.config.healthCheckInterval);
  }

  checkCoordinatorHealth() {
    let failedAttempts = 0;
    const maxAttempts = 3;

    const check = () => {
      this.sendMessage("HEALTH_CHECK", this.config.coordinator, this.port);

      const timeout = setTimeout(() => {
        failedAttempts++;
        console.log(
          `[${this.serverIp}] Координатор ${this.config.coordinator} не ответил (попытка ${failedAttempts}/${maxAttempts})`
        );

        if (failedAttempts >= maxAttempts) {
          console.log(
            `[${this.serverIp}] Координатор недоступен! Инициирую выборы`
          );
          this.startElection();
        } else {
          check();
        }
      }, 1000);

      // Слушаем ответ
      const responseHandler = (msg: string, rinfo: RemoteInfo) => {
        if (
          msg.toString() === "ALIVE" &&
          rinfo.address === this.config.coordinator
        ) {
          clearTimeout(timeout);
          this.socket.removeListener("message", responseHandler);
          console.log(
            `[${this.serverIp}] Координатор ${this.config.coordinator} жив`
          );
        }
      };

      this.socket.on("message", responseHandler);
    };

    check();
  }

  sendMessage(message: string, address: string, port: number) {
    this.socket.send(Buffer.from(message), port, address, (err) => {
      if (err) {
        console.error(
          `[${this.serverIp}] Ошибка отправки сообщения на ${address}:${port}:`,
          err
        );
      } else {
        console.log(`[${this.serverIp}] Сообщение отправлено на ${address}:${port}:`)
      }
    });
  }
}

// Запуск сервера
const serverIp = process.argv[2];
if (!serverIp) {
  console.error("Укажите IP адрес сервера: node time-server.js <IP>");
  process.exit(1);
}

new TimeServer(serverIp);
