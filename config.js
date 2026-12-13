export function getPort(value = process.env.PORT) {
  if (value === undefined) return 3000;

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value "${value}". PORT must be an integer from 1 to 65535.`);
  }

  return port;
}

