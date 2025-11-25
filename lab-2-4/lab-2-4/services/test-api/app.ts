import axios from "axios";
import readline from "readline";

interface PostsData {
  channel: string;
  value: string | number;
}

const IP = '10.44.124.206'

const channelFirstTest: PostsData = { channel: "channel-1-test", value: 8 };
const channelSecondTest: PostsData = { channel: "channel-2-test", value: 3 };

const getPoll = async () => {
  try {
    const res = await axios.get(`http://localhost:3000/poll`);
    console.log(`=== GET POLL === \n ${JSON.stringify(res.data, null, 2)}`);
  } catch (err: any) {
    console.error(`=== ERROR === \n ${err.message}`);
  }
};

const getCentralData = async () => {
  try {
    const res = await axios.get(`http://localhost:3000/central-data`);
    console.log(
      `=== GET CENTRAL DATA === \n ${JSON.stringify(res.data, null, 2)}`
    );
  } catch (err: any) {
    console.error(`=== ERROR === \n ${err.message}`);
  }
};

const getMeasurements = async (port: 3001 | 3002 = 3001) => {
  try {
    const res = await axios.get(`http://${IP}:${port}/measurements`);
    console.log(
      `=== GET MEASUREMENTS PORT ${port} === \n ${JSON.stringify(
        res.data,
        null,
        2
      )}`
    );
  } catch (err: any) {
    console.error(`=== ERROR PORT ${port} === \n ${err.message}`);
  }
};

const postMeasurements = async (port: 3001 | 3002 = 3001) => {
  try {
    const res = await axios.post(
      `http://${IP}:${port}/measurements`,
      port === 3001 ? channelFirstTest : channelSecondTest
    );
    console.log(
      `=== POST MEASUREMENTS PORT ${port} === \n ${JSON.stringify(
        res.data,
        null,
        2
      )}`
    );
  } catch (err: any) {
    console.error(`=== ERROR PORT ${port} === \n ${err.message}`);
  }
};

const showMenu = () => {
  console.log("\n=== МЕНЮ ТЕСТИРОВАНИЯ API ===");
  console.log("1 - GET /poll");
  console.log("2 - GET /central-data");
  console.log("3 - GET /measurements (port 3001)");
  console.log("4 - GET /measurements (port 3002)");
  console.log("5 - POST /measurements (port 3001)");
  console.log("6 - POST /measurements (port 3002)");
  console.log("0 - Выход");
  console.log("=============================\n");
};

// Бесконечный цикл с async/await
const main = async () => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (prompt: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(prompt, resolve);
    });
  };

  const clearConsole = () => {
    console.clear();
  };

  // Функция для паузы с ожиданием нажатия любой клавиши
  const waitForAnyKey = async (): Promise<void> => {
    console.log("\n\nНажмите любую клавишу для продолжения...");
    return new Promise((resolve) => {
      process.stdin.once("data", () => {
        resolve();
      });
    });
  };

  console.log("🚀 Запуск тестера API endpoints...");

  while (true) {
    clearConsole();
    showMenu();
    const input = await question("Выберите опцию (0-6): ");

    switch (input.trim()) {
      case "1":
        await getPoll();
        await waitForAnyKey();
        break;
      case "2":
        await getCentralData();
        await waitForAnyKey();
        break;
      case "3":
        await getMeasurements(3001);
        await waitForAnyKey();
        break;
      case "4":
        await getMeasurements(3002);
        await waitForAnyKey();
        break;
      case "5":
        await postMeasurements(3001);
        await waitForAnyKey();
        break;
      case "6":
        await postMeasurements(3002);
        await waitForAnyKey();
        break;
      case "0":
        console.log("👋 Выход из программы...");
        await waitForAnyKey();
        rl.close();
        return;
      default:
        console.log("Неизвестная команда. Попробуйте снова.");
        await waitForAnyKey();
    }
  }
};

// Запуск программы
main().catch(console.error);
