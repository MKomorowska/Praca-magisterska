import http from 'k6/http';
import { check, sleep } from 'k6';

const mode = (__ENV.MODE || 'bff').toLowerCase();
const render = (__ENV.RENDER || 'csr').toLowerCase();
const page = 'list';
const baseUrl = (__ENV.BASE_URL || 'http://34.107.109.52').replace(/\/$/, '');
const vus = Number(__ENV.VUS || 500);
const requestsPerVu = Number(__ENV.REQUESTS_PER_VU || 100);
const testDuration = __ENV.DURATION || '60s';
const warmupRequests = Number(__ENV.WARMUP_REQUESTS || 0);
const requestTimeout = __ENV.REQUEST_TIMEOUT || '10s';
const discardResponseBodies = (__ENV.DISCARD_RESPONSE_BODIES || '1') !== '0';
let sentRequests = false;

const endpoints = {
  direct: {
    csr: {
      list: __ENV.DIRECT_CSR_LIST_URL || `${baseUrl}/csr/direct/blog`,
    },
    ssg: {
      list: __ENV.DIRECT_SSG_LIST_URL || `${baseUrl}/ssg/direct/blog`,
    },
  },
  gateway: {
    csr: {
      list: __ENV.GATEWAY_CSR_LIST_URL || `${baseUrl}/csr/gateway/blog`,
    },
    ssg: {
      list: __ENV.GATEWAY_SSG_LIST_URL || `${baseUrl}/ssg/gateway/blog`,
    },
  },
  bff: {
    csr: {
      list: __ENV.BFF_CSR_LIST_URL || `${baseUrl}/csr/bff/blog`,
    },
    ssg: {
      list: __ENV.BFF_SSG_LIST_URL || `${baseUrl}/ssg/bff/blog`,
    },
  },
  event: {
    csr: {
      list: __ENV.EVENT_CSR_LIST_URL || `${baseUrl}/csr/event/blog`,
    },
    ssg: {
      list: __ENV.EVENT_SSG_LIST_URL || `${baseUrl}/ssg/event/blog`,
    },
  },
};

function buildRequest() {
  const config = endpoints[mode];
  if (!config) {
    throw new Error(`Unknown MODE: ${mode}`);
  }

  const renderConfig = config[render];
  if (!renderConfig) {
    throw new Error(`Unknown RENDER: ${render}`);
  }

  return {
    url: renderConfig.list,
    headers: buildHeaders(),
  };
}

export const options = {
  discardResponseBodies,
  scenarios: {
    main: {
      executor: 'constant-vus',
      vus,
      duration: testDuration,
      exec: 'main',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
  },
};

export function setup() {
  const target = buildRequest();

  for (let i = 0; i < warmupRequests; i += 1) {
    http.get(target.url, {
      headers: target.headers,
      timeout: requestTimeout,
    });
  }

  return target;
}

function buildHeaders() {
  return mode === 'event' ? { 'X-Integration-Mode': 'event' } : {};
}

export function main(target) {
  if (sentRequests) {
    sleep(1);
    return;
  }

  sentRequests = true;

  for (let i = 0; i < requestsPerVu; i += 1) {
    const res = http.get(target.url, {
      headers: target.headers ?? buildHeaders(),
      timeout: requestTimeout,
      tags: {
        mode,
        render,
        page,
      },
    });

    const ok = check(res, {
      'status is 200': (r) => r.status === 200,
    });

    if (!ok) {
      console.log(`status=${res.status}`);
      console.log(`body=${res.body}`);
    }
  }
}