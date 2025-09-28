// Centralized API Configuration for all trading bots
import dotenv from 'dotenv';
dotenv.config();

// Primary and backup RPC endpoints
export const RPC_ENDPOINTS = {
  primary: process.env.RPC_URL || 'https://rpc.shyft.to?api_key=7Rt0hE2MGrr0R668',
  backups: [
    'https://rpc.shyft.to?api_key=t3zFJjMFGdo1eCZc',
    'https://ultra.swqos.solanavibestation.com/?api_key=4c23252afdacb7860ad5de1d3d3daea2',
    'https://solana-api.instantnodes.io/token-dMuwjOK7nHyM8HdJvpbiHfKlpMLhfLoi',
    'http://92.204.192.50:54331',
    'https://mainnet.helius-rpc.com/?api-key=cd716db1-6133-46b4-9f2f-59f5b72c329b',
    'http://67.213.120.33:8899',
    'https://solana-rpc.publicnode.com'
  ]
};

// gRPC endpoints and tokens
export const GRPC_CONFIG = {
  endpoints: [
    {
      url: process.env.GRPC_ENDPOINT || 'https://ultra.grpc.solanavibestation.com',
      token: process.env.GRPCTOKEN || '45051a801143c59510aef2b375b0f8f1'
    },
    {
      url: 'https://grpc.ny.shyft.to/',
      token: '935103d8-187a-4e97-8d82-5fd1f68cef22'
    },
    {
      url: 'solana-yellowstone-grpc.publicnode.com:443',
      token: null // Public endpoint
    }
  ]
};

// WebSocket endpoints
export const WEBSOCKET_ENDPOINTS = {
  primary: 'wss://solana-rpc.publicnode.com',
  backups: [
    'wss://rpc.shyft.to/ws?api_key=7Rt0hE2MGrr0R668'
  ]
};

// Trading services configuration
export const TRADING_SERVICES = {
  nozomi: {
    url: process.env.NOZOMI_URL || 'http://ams1.nozomi.temporal.xyz/',
    backupUrl: process.env.NOZOMI_URL_BACKUP || 'http://ewr1.nozomi.temporal.xyz/?c=4516a74a-ad06-4faf-9de4-10cce6e37f6b',
    uuid: process.env.NOZOMI_UUID || '4516a74a-ad06-4faf-9de4-10cce6e37f6b',
    tipAccount: process.env.NOZOMI_TIP_ACCOUNT || 'nozWNju6dY353eMkMqURqwQEoM3SFgEKC6psLCSfUne',
    tipLamports: Number(process.env.NOZOMI_TIP_LAMPORTS || 200000)
  },
  nextblock: {
    url: process.env.NEXT_BLOCK_URL || 'https://ny.nextblock.io/api/v2/submit',
    apiKey: process.env.NEXTBLOCK_API_KEY || 'trial1752153681-UTJSpE5Nz%2BMy0lWqP8eW63o9OEVd9xOMZQrzf3gHJt8%3D'
  },
  zeroslot: {
    url: process.env.ZEROSLOT_RPC_URL || 'http://ny1.0slot.trade/?api-key=ca6fc089f334462e90d47012d2a17b9c',
    backupUrl: process.env.ZEROSLOT_BACKUP_URL || 'http://ams1.0slot.trade/?api-key=a1edaae64b574b4e906304f2b331b474',
    newUrl: process.env.ZERO_SLOT_URL || 'http://ny1.0slot.trade/?api-key=f5815cad762f468882f1b66cf0d905ff',
    healthUrl: process.env.ZERO_SLOT_HEALTH || 'https://ny1.0slot.trade/health',
    tipValue: Number(process.env.ZERO_SLOT_TIP_VALUE || 0.0015),
    tipAccount: process.env.SLOT_TIP_ACCOUNT || '6rYLG55Q9RpsPGvqdPNJs4z5WTxJVatMB8zV3WJhs5EK'
  }
};

// Birdeye API configuration
export const BIRDEYE_CONFIG = {
  baseUrl: 'https://public-api.birdeye.so',
  apiKey: process.env.BIRDEYE_API_KEY || '764c1429ef6f4b96b8cb6ace82515ed0',
  headers: {
    'X-API-KEY': process.env.BIRDEYE_API_KEY || '764c1429ef6f4b96b8cb6ace82515ed0',
    'Content-Type': 'application/json'
  }
};

// Jupiter API configuration
export const JUPITER_CONFIG = {
  baseUrl: 'https://quote-api.jup.ag',
  ultraUrl: 'https://ultra-api.jup.ag',
  swapUrl: 'https://lite-api.jup.ag',
  priceUrl: 'https://price.jup.ag',
  tokenUrl: 'https://tokens.jup.ag',
  headers: {
    'Content-Type': 'application/json'
  }
};

// API rate limiting and retry configuration
export const API_CONFIG = {
  retryAttempts: 3,
  retryDelay: 1000,
  timeout: 30000,
  rateLimit: {
    birdeye: 60, // requests per minute
    jupiter: 120, // requests per minute
    rpc: 200 // requests per minute
  }
};

export default {
  RPC_ENDPOINTS,
  GRPC_CONFIG,
  WEBSOCKET_ENDPOINTS,
  TRADING_SERVICES,
  BIRDEYE_CONFIG,
  JUPITER_CONFIG,
  API_CONFIG
};