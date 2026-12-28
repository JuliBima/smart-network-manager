/**
 * Local HTTP/HTTPS proxy server.
 *
 * Listens on 127.0.0.1:<proxyPort> (default 18877).
 * When a request arrives:
 *   1. Extracts destination host + port.
 *   2. Resolves which network should serve this destination (domain rules).
 *   3. If the current network is wrong, requests a WiFi switch via NetworkController.
 *   4. Waits for the switch, then forwards the request.
 *
 * HTTPS: handled via CONNECT tunneling only. No MITM, no cert interception.
 */

import net from 'net'
import http from 'http'
import { networkController } from '../engine/network-controller'
import { addLog, getSetting } from '../engine/store'
import { getCurrentSSID } from '../engine/wifi-manager'

let proxyServer: http.Server | null = null
let running = false
let activePort = 0

export function isProxyRunning(): boolean { return running }
export function getProxyPort(): number { return activePort }

export async function startProxy(port?: number): Promise<number> {
  const listenPort = port ?? getSetting('proxyPort')

  if (proxyServer) return activePort

  proxyServer = http.createServer()

  // HTTP requests
  proxyServer.on('request', async (req: http.IncomingMessage, res: http.ServerResponse) => {
    const url = req.url ?? ''
    let targetHost: string
    let targetPort: number

    try {
      const parsed = new URL(url.startsWith('http') ? url : `http://${url}`)
      targetHost = parsed.hostname
      targetPort = parseInt(parsed.port || '80', 10)
    } catch {
      res.writeHead(400)
      res.end('Bad Request')
      return
    }

    const targetNetwork = networkController.resolveNetworkForDestination(targetHost, targetPort)
    await ensureNetwork(targetNetwork, `proxy:http:${targetHost}`)

    const parsedUrl = new URL(url.startsWith('http') ? url : `http://${url}`)
    const options: http.RequestOptions = {
      hostname: targetHost,
      port: targetPort,
      path: parsedUrl.pathname + (parsedUrl.search ?? ''),
      method: req.method,
      headers: req.headers,
    }

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode ?? 200, proxyRes.headers)
      proxyRes.pipe(res)
    })

    proxyReq.on('error', (err) => {
      if (!res.headersSent) res.writeHead(502)
      res.end(`Proxy error: ${err.message}`)
    })

    req.pipe(proxyReq)

    addLog({
      timestamp: Date.now(),
      event: 'proxy-request',
      fromSSID: null,
      toSSID: null,
      trigger: `http:${targetHost}:${targetPort}`,
      success: true,
      note: `network:${targetNetwork}`,
    })
  })

  // HTTPS CONNECT tunneling (no interception – routing decision only, then raw TCP tunnel)
  proxyServer.on('connect', async (req: http.IncomingMessage, clientSocket: net.Socket, head: Buffer) => {
    const [targetHost, portStr] = (req.url ?? '').split(':')
    const targetPort = parseInt(portStr ?? '443', 10)

    const targetNetwork = networkController.resolveNetworkForDestination(targetHost, targetPort)
    await ensureNetwork(targetNetwork, `proxy:https:${targetHost}`)

    const serverSocket = net.connect(targetPort, targetHost, () => {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
      serverSocket.write(head)
      serverSocket.pipe(clientSocket)
      clientSocket.pipe(serverSocket)
    })

    serverSocket.on('error', () => {
      clientSocket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n')
      clientSocket.end()
    })

    clientSocket.on('error', () => serverSocket.destroy())

    addLog({
      timestamp: Date.now(),
      event: 'proxy-request',
      fromSSID: null,
      toSSID: null,
      trigger: `https:${targetHost}:${targetPort}`,
      success: true,
      note: `network:${targetNetwork}`,
    })
  })

  return new Promise((resolve, reject) => {
    proxyServer!.listen(listenPort, '127.0.0.1', () => {
      running = true
      activePort = listenPort
      console.log(`[SNM Proxy] Listening on 127.0.0.1:${listenPort}`)
      resolve(listenPort)
    })

    proxyServer!.on('error', (err: NodeJS.ErrnoException) => {
      proxyServer = null
      running = false
      if (err.code === 'EADDRINUSE') {
        // Port already taken – likely another SNM instance. Log and continue gracefully.
        console.warn(`[SNM Proxy] Port ${listenPort} already in use. Proxy disabled for this session.`)
        resolve(-1)
      } else {
        reject(err)
      }
    })
  })
}

export function stopProxy(): void {
  proxyServer?.close()
  proxyServer = null
  running = false
  activePort = 0
}

async function ensureNetwork(targetNetwork: 'development' | 'default', trigger: string): Promise<void> {
  const devSSID = getSetting('devSSID')
  const defaultSSID = getSetting('defaultSSID')
  const targetSSID = targetNetwork === 'development' ? devSSID : defaultSSID

  const currentSSID = await getCurrentSSID()
  if (currentSSID === targetSSID) return

  let lockId: string | undefined
  if (targetNetwork === 'development') {
    lockId = networkController.acquireLock(trigger, 'development')
  }

  const result = await networkController.requestSwitch(targetSSID, 'domain-rule', trigger)

  if (!result.success && lockId) {
    networkController.releaseLock(lockId)
  }
}
