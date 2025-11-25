export interface ConfigType {
  servers: string[];
  coordinator: string;
  proxy: string;
  port: number;
  healthCheckInterval: number;
  electionTimeout: number;
}

export const config: ConfigType = {
  servers: ["10.107.55.191", "10.107.55.192", "10.107.55.193"],
  coordinator: "10.107.55.193",
  proxy: "10.107.55.162",
  port: 5555,
  healthCheckInterval: 5000,
  electionTimeout: 3000,
};
// export const config: ConfigType = {
//   servers: ["10.44.124.11", "10.44.124.206"],
//   coordinator: "10.44.124.206",
//   proxy: "10.44.124.162",
//   port: 5555,
//   healthCheckInterval: 5000,
//   electionTimeout: 3000,
// };
