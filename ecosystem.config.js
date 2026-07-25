module.exports = {
  apps: [
    {
      name: "frontend-nfc",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: "/home/webapp/projects/nfc-profiles/nfc-cards-frontend",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 10000,
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 10000,
      },
    },
  ],
};
