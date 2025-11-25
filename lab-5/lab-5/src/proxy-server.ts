import dgram, { RemoteInfo, Socket } from "dgram";
import { config, ConfigType } from "./appConfig";

class ProxyServer {
  port: number;
  socket: Socket;
  config: ConfigType;
  private lastClient: { address: string; port: number } | null = null;

  constructor() {
    this.port = 5555;
    this.socket = dgram.createSocket("udp4");
    this.config = config;

    this.setupSocket();
    // this.startCoordinatorUpdates();
  }

  setupSocket() {
    this.socket.on("message", (msg, rinfo) => {
      const message = msg.toString();

      if (message.startsWith("COORDINATOR:")) {
        const [_, newCoordinator] = message.split(":");
        this.config.coordinator = newCoordinator;
        console.log(`[ПРОКСИ] Обновлен координатор: ${newCoordinator}`);
        return; // ← ВАЖНО: выходим после обработки
      }

      if (message === "TIME_REQUEST") {
        this.lastClient = { address: rinfo.address, port: rinfo.port };
        this.handleTimeRequest(rinfo);
      } else {
        if (this.lastClient) {
          this.socket.send(
            msg,
            this.lastClient.port,
            this.lastClient.address,
            (err) => {
              if (err) {
                console.error(`[ПРОКСИ] Ошибка отправки ответа клиенту:`, err);
              } else {
                console.log(
                  `[ПРОКСИ] Ответ отправлен клиенту ${
                    this.lastClient!.address
                  }:${this.lastClient!.port}`
                );
              }
              setTimeout(() => (this.lastClient = null), 1000);
            }
          );
        }
      }
    });

    this.socket.on("listening", () => {
      const address = this.socket.address();
      console.log(
        `[ПРОКСИ] Сервер-посредник запущен на ${address.address}:${address.port}`
      );
      console.log(`[ПРОКСИ] Текущий координатор: ${this.config.coordinator}`);
    });

    this.socket.bind(this.port, this.config.proxy);
  }

  handleTimeRequest(rinfo: RemoteInfo) {
    const coordinator = this.config.coordinator;

    if (!coordinator) {
      console.log(
        `[ПРОКСИ] ${new Date().toISOString()} - Клиент ${rinfo.address}:${
          rinfo.port
        } - НЕТ КООРДИНАТОРА`
      );
      this.socket.send(
        Buffer.from("NO_COORDINATOR"),
        rinfo.port,
        rinfo.address
      );
      this.lastClient = null;
      return;
    }

    console.log(
      `[ПРОКСИ] ${new Date().toISOString()} - Клиент ${rinfo.address}:${
        rinfo.port
      } -> Координатор ${coordinator}`
    );

    // Перенаправляем запрос координатору
    this.socket.send(
      Buffer.from("TIME_REQUEST"),
      this.config.port,
      coordinator,
      (err) => {
        if (err) {
          console.error(
            `[ПРОКСИ] Ошибка отправки запроса координатору ${coordinator}:`,
            err
          );
          console.log(
            `[ПРОКСИ] ${new Date().toISOString()} - СБОЙ: координатор ${coordinator} недоступен`
          );

          this.socket.send(
            Buffer.from("COORDINATOR_UNAVAILABLE"),
            rinfo.port,
            rinfo.address
          );
          this.lastClient = null;
        }
      }
    );
  }
}

new ProxyServer();
