const DEFAULT_PORT = 3000;

export function getPort() {
  const rawPort = process.env.PORT;

  if (rawPort === undefined || rawPort.trim() === "") {
    return DEFAULT_PORT;
  }

  const parsedPort = Number(rawPort);

  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    throw new Error(
      `Invalid PORT "${rawPort}". Please provide a whole number between 1 and 65535.`
    );
  }

  return parsedPort;
}
