export const NOTE_COLORS = [
  {
    id: "default",
    label: "Default",
    light: "#ffffff",
    dark: "#202124",
    lightBorder: "#e0e0e0",
    darkBorder: "#5f6368",
  },
  {
    id: "coral",
    label: "Koral",
    light: "#faafa8",
    dark: "#77172e",
    lightBorder: "#faafa8",
    darkBorder: "#77172e",
  },
  {
    id: "peach",
    label: "Persik",
    light: "#f39f76",
    dark: "#692b17",
    lightBorder: "#f39f76",
    darkBorder: "#692b17",
  },
  {
    id: "sand",
    label: "Pasir",
    light: "#fff8b8",
    dark: "#7c4a03",
    lightBorder: "#fff8b8",
    darkBorder: "#7c4a03",
  },
  {
    id: "mint",
    label: "Mint",
    light: "#e2f6d3",
    dark: "#264d3b",
    lightBorder: "#e2f6d3",
    darkBorder: "#264d3b",
  },
  {
    id: "sage",
    label: "Sage",
    light: "#b4ddd3",
    dark: "#0c625d",
    lightBorder: "#b4ddd3",
    darkBorder: "#0c625d",
  },
  {
    id: "fog",
    label: "Kabut",
    light: "#d4e4ed",
    dark: "#256377",
    lightBorder: "#d4e4ed",
    darkBorder: "#256377",
  },
  {
    id: "storm",
    label: "Badai",
    light: "#aeccdc",
    dark: "#284255",
    lightBorder: "#aeccdc",
    darkBorder: "#284255",
  },
  {
    id: "dusk",
    label: "Senja",
    light: "#d3bfdb",
    dark: "#472e5b",
    lightBorder: "#d3bfdb",
    darkBorder: "#472e5b",
  },
  {
    id: "blossom",
    label: "Bunga",
    light: "#f6e2dd",
    dark: "#6c394f",
    lightBorder: "#f6e2dd",
    darkBorder: "#6c394f",
  },
  {
    id: "clay",
    label: "Tanah Liat",
    light: "#e9e3d4",
    dark: "#4b443a",
    lightBorder: "#e9e3d4",
    darkBorder: "#4b443a",
  },
  {
    id: "chalk",
    label: "Kapur",
    light: "#efeff1",
    dark: "#232427",
    lightBorder: "#efeff1",
    darkBorder: "#232427",
  },
];

export const getNoteColorStyle = (colorId, isDark) => {
  const found =
    NOTE_COLORS.find((c) => c.id === colorId) || NOTE_COLORS[0];
  return {
    backgroundColor: isDark ? found.dark : found.light,
    borderColor: isDark ? found.darkBorder : found.lightBorder,
  };
};
