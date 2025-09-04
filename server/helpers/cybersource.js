// server/helpers/cybersource.js
const cybersourceRestApi = require('cybersource-rest-client');

const config = {
  authenticationType: "http_signature",
  runEnvironment: "apitest.cybersource.com", // أو api.cybersource.com في live
  merchantID: "147258369_1756454434",       // Organization ID
  merchantKeyId: "5ddb96d7-9927-4aae-b069-1554812d4c91", // Key
  merchantsecretKey: "VAHkLaS7nehjxjpjgleOgQsYDNRLjN56vcg00oCuFD0=", // Shared secret
};

module.exports = config;
