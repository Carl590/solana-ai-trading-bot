// Enhanced Endpoint Monitoring Service
import axios from 'axios';
import chalk from 'chalk';
import { TRADING_SERVICES } from './api-config.js';

class EndpointMonitor {
  constructor() {
    this.endpoints = this.initializeEndpoints();
    this.healthHistory = new Map();
    this.monitoringInterval = 30000; // 30 seconds
    this.isMonitoring = false;
  }

  initializeEndpoints() {
    return {
      // Nozomi endpoints
      nozomi_primary: {
        name: 'Nozomi Primary',
        url: TRADING_SERVICES.nozomi.url,
        type: 'rpc',
        service: 'nozomi'
      },
      nozomi_backup: {
        name: 'Nozomi Backup',
        url: TRADING_SERVICES.nozomi.backupUrl,
        type: 'rpc',
        service: 'nozomi'
      },
      
      // ZeroSlot endpoints
      zeroslot_new: {
        name: 'ZeroSlot New',
        url: TRADING_SERVICES.zeroslot.newUrl,
        type: 'rpc',
        service: 'zeroslot'
      },
      zeroslot_primary: {
        name: 'ZeroSlot Primary',
        url: TRADING_SERVICES.zeroslot.url,
        type: 'rpc', 
        service: 'zeroslot'
      },
      zeroslot_backup: {
        name: 'ZeroSlot Backup',
        url: TRADING_SERVICES.zeroslot.backupUrl,
        type: 'rpc',
        service: 'zeroslot'
      },
      zeroslot_health: {
        name: 'ZeroSlot Health',
        url: TRADING_SERVICES.zeroslot.healthUrl,
        type: 'health',
        service: 'zeroslot'
      },
      
      // NextBlock endpoint
      nextblock: {
        name: 'NextBlock',
        url: TRADING_SERVICES.nextblock.url,
        type: 'api',
        service: 'nextblock'
      }
    };
  }

  async checkEndpointHealth(endpoint) {
    const startTime = Date.now();
    
    try {
      let response;
      
      if (endpoint.type === 'health') {
        // Simple HTTP GET for health endpoints
        response = await axios.get(endpoint.url, {
          timeout: 5000,
          validateStatus: (status) => status < 500
        });
        
        return {
          healthy: response.status >= 200 && response.status < 300,
          latency: Date.now() - startTime,
          status: response.status,
          data: response.data,
          error: null
        };
      } 
      else if (endpoint.type === 'api') {
        // API endpoint check (OPTIONS or GET)
        try {
          response = await axios.options(endpoint.url, { timeout: 5000 });
        } catch (optionsError) {
          // If OPTIONS fails, try GET
          response = await axios.get(endpoint.url, { 
            timeout: 5000,
            validateStatus: (status) => status < 500
          });
        }
        
        return {
          healthy: response.status >= 200 && response.status < 500,
          latency: Date.now() - startTime,
          status: response.status,
          error: null
        };
      }
      else if (endpoint.type === 'rpc') {
        // RPC endpoint check with JSON-RPC call
        const rpcPayload = {
          jsonrpc: '2.0',
          id: 1,
          method: 'getHealth'
        };
        
        response = await axios.post(endpoint.url, rpcPayload, {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json'
          },
          validateStatus: (status) => status < 500
        });
        
        return {
          healthy: response.status === 200 && (!response.data.error || response.data.result),
          latency: Date.now() - startTime,
          status: response.status,
          rpcResult: response.data,
          error: null
        };
      }
    } catch (error) {
      return {
        healthy: false,
        latency: Date.now() - startTime,
        status: error.response?.status || 0,
        error: error.message,
        errorCode: error.code
      };
    }
  }

  async checkAllEndpoints() {
    console.log(chalk.cyan('🔍 Checking endpoint health...'));
    
    const results = {};
    const checks = Object.entries(this.endpoints).map(async ([key, endpoint]) => {
      const health = await this.checkEndpointHealth(endpoint);
      results[key] = {
        ...endpoint,
        ...health,
        timestamp: Date.now()
      };
      
      // Update history
      if (!this.healthHistory.has(key)) {
        this.healthHistory.set(key, []);
      }
      const history = this.healthHistory.get(key);
      history.push(health);
      
      // Keep only last 100 checks
      if (history.length > 100) {
        history.shift();
      }
      
      return { key, health };
    });
    
    await Promise.all(checks);
    
    this.displayResults(results);
    return results;
  }

  displayResults(results) {
    console.log(chalk.blue('\\n📊 Endpoint Health Report:\\n'));
    
    Object.entries(results).forEach(([key, result]) => {
      const status = result.healthy ? chalk.green('✅ HEALTHY') : chalk.red('❌ UNHEALTHY');
      const latency = result.latency ? chalk.blue(`${result.latency}ms`) : chalk.gray('N/A');
      
      console.log(`${status} ${chalk.white(result.name)} (${latency})`);
      
      if (result.error) {
        console.log(`   ${chalk.red('Error:')} ${result.error}`);
      }
      
      if (result.status) {
        const statusColor = result.status >= 200 && result.status < 300 ? 'green' : 'red';
        console.log(`   ${chalk[statusColor]('Status:')} ${result.status}`);
      }
      
      if (result.type === 'health' && result.data) {
        console.log(`   ${chalk.cyan('Data:')} ${JSON.stringify(result.data)}`);
      }
      
      console.log(''); // Empty line for spacing
    });
  }

  getHealthStats(endpointKey) {
    const history = this.healthHistory.get(endpointKey);
    if (!history || history.length === 0) {
      return null;
    }
    
    const healthy = history.filter(h => h.healthy).length;
    const total = history.length;
    const avgLatency = history.reduce((sum, h) => sum + (h.latency || 0), 0) / total;
    const uptime = (healthy / total) * 100;
    
    return {
      uptime: uptime.toFixed(2),
      avgLatency: Math.round(avgLatency),
      totalChecks: total,
      healthyChecks: healthy
    };
  }

  getAllStats() {
    const stats = {};
    Object.keys(this.endpoints).forEach(key => {
      stats[key] = this.getHealthStats(key);
    });
    return stats;
  }

  displayStats() {
    console.log(chalk.magenta('\\n📈 Endpoint Statistics:\\n'));
    
    const stats = this.getAllStats();
    Object.entries(stats).forEach(([key, stat]) => {
      if (stat) {
        const endpoint = this.endpoints[key];
        const uptimeColor = stat.uptime >= 95 ? 'green' : stat.uptime >= 80 ? 'yellow' : 'red';
        
        console.log(chalk.white(`${endpoint.name}:`));
        console.log(`   ${chalk[uptimeColor]('Uptime:')} ${stat.uptime}%`);
        console.log(`   ${chalk.blue('Avg Latency:')} ${stat.avgLatency}ms`);
        console.log(`   ${chalk.gray('Checks:')} ${stat.healthyChecks}/${stat.totalChecks}`);
        console.log('');
      }
    });
  }

  startMonitoring() {
    if (this.isMonitoring) {
      console.log(chalk.yellow('Monitoring is already running'));
      return;
    }
    
    this.isMonitoring = true;
    console.log(chalk.green(`🚀 Started endpoint monitoring (${this.monitoringInterval/1000}s intervals)`));
    
    // Initial check
    this.checkAllEndpoints();
    
    // Set up interval
    this.monitoringIntervalId = setInterval(() => {
      this.checkAllEndpoints();
    }, this.monitoringInterval);
  }

  stopMonitoring() {
    if (!this.isMonitoring) {
      console.log(chalk.yellow('Monitoring is not running'));
      return;
    }
    
    this.isMonitoring = false;
    if (this.monitoringIntervalId) {
      clearInterval(this.monitoringIntervalId);
    }
    
    console.log(chalk.red('⏹️  Stopped endpoint monitoring'));
  }

  // Get best endpoint for a service
  getBestEndpoint(serviceName) {
    const serviceEndpoints = Object.entries(this.endpoints)
      .filter(([key, endpoint]) => endpoint.service === serviceName)
      .map(([key, endpoint]) => ({
        key,
        ...endpoint,
        stats: this.getHealthStats(key)
      }))
      .filter(endpoint => endpoint.stats && endpoint.stats.uptime > 0)
      .sort((a, b) => {
        // Sort by uptime first, then by latency
        const uptimeDiff = parseFloat(b.stats.uptime) - parseFloat(a.stats.uptime);
        if (Math.abs(uptimeDiff) < 1) {
          return a.stats.avgLatency - b.stats.avgLatency;
        }
        return uptimeDiff;
      });
    
    return serviceEndpoints.length > 0 ? serviceEndpoints[0] : null;
  }

  // Get service recommendations
  getServiceRecommendations() {
    const services = ['nozomi', 'zeroslot', 'nextblock'];
    const recommendations = {};
    
    services.forEach(service => {
      const best = this.getBestEndpoint(service);
      if (best) {
        recommendations[service] = {
          endpoint: best.name,
          url: best.url,
          uptime: best.stats.uptime,
          avgLatency: best.stats.avgLatency
        };
      }
    });
    
    return recommendations;
  }

  displayRecommendations() {
    console.log(chalk.magenta('\\n🎯 Service Recommendations:\\n'));
    
    const recommendations = this.getServiceRecommendations();
    Object.entries(recommendations).forEach(([service, rec]) => {
      console.log(chalk.white(`${service.toUpperCase()}:`));
      console.log(`   ${chalk.green('Recommended:')} ${rec.endpoint}`);
      console.log(`   ${chalk.blue('Uptime:')} ${rec.uptime}%`);
      console.log(`   ${chalk.blue('Latency:')} ${rec.avgLatency}ms`);
      console.log('');
    });
  }
}

// Export singleton instance
const endpointMonitor = new EndpointMonitor();

export default endpointMonitor;

// CLI interface
if (process.argv[2] === 'monitor') {
  const command = process.argv[3];
  
  switch (command) {
    case 'start':
      endpointMonitor.startMonitoring();
      break;
    case 'stop':
      endpointMonitor.stopMonitoring();
      break;
    case 'check':
      endpointMonitor.checkAllEndpoints();
      break;
    case 'stats':
      endpointMonitor.displayStats();
      break;
    case 'recommend':
      endpointMonitor.displayRecommendations();
      break;
    default:
      console.log('Usage: node endpoint-monitor.js monitor <start|stop|check|stats|recommend>');
      break;
  }
}