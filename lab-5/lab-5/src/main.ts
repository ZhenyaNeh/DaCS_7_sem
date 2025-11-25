import { spawn } from "child_process";
import { config } from "./appConfig";

// Читаем конфигурацию
// const config = JSON.parse(fs.readFileSync("./config.json", "utf8"));

console.log("=== ЗАПУСК КЛАСТЕРА ВЫСОКОЙ ГОТОВНОСТИ ===\n");

// Запускаем серверы времени
config.servers.forEach((server) => {
  console.log(`Запуск сервера времени: ${server}`);
  const serverProcess = spawn("npx", ["ts-node", "src/time-server.ts", server], {
    stdio: "inherit",
    shell: true  // Добавляем shell для Windows
  });
});

console.log("\nСерверы времени запущены. Запустите прокси-сервер отдельно:");
console.log("node proxy-server.ts");
console.log("\nДля тестирования запустите клиента:");
console.log("node client.ts");
