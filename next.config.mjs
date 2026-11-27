export default {
  poweredByHeader: false,
  webpack(config) {
    config.module.rules.push({
      test: /\.html$/,
      resourceQuery: /raw/,
      type: 'asset/source',
    });
    return config;
  },
};
