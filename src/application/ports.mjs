// Inbound: HTTP or CLI invokes use cases. Outbound: injected contracts only.
export function requirePorts(ports) {
  const methods = {bank:['list','get'], memory:['saveAttempt','latestAttempt','list','clear'], readModel:['summary'], clock:['now'], ids:['next']};
  for (const [name, names] of Object.entries(methods)) for (const method of names) {
    if (typeof ports[name]?.[method] !== 'function') throw new TypeError(`Missing port: ${name}.${method}`);
  }
  return ports;
}
