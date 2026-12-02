export default {
  async redirects(){return [
    {source:'/login',destination:'/?open=login',permanent:false},
    {source:'/checkout',destination:'/?open=checkout',permanent:false}
  ];},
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
