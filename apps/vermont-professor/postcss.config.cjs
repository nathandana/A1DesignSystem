module.exports = {
  plugins: {
    "@csstools/postcss-global-data": {
      files: [
        require.resolve("@gtivr4/a1-design-system-react/breakpoints.css"),
      ],
    },
    "postcss-custom-media": {},
  },
};
