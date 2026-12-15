import { useState, useEffect } from "react";

const getColumnCount = (width) => {
  if (width >= 1280) return 4;
  if (width >= 768) return 3;
  if (width >= 640) return 2;
  return 1;
};

export const useMasonryColumns = () => {
  const [cols, setCols] = useState(() =>
    typeof window !== "undefined" ? getColumnCount(window.innerWidth) : 1
  );

  useEffect(() => {
    const onResize = () => setCols(getColumnCount(window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return cols;
};

export const distributeIntoColumns = (items, colCount) => {
  const columns = Array.from({ length: colCount }, () => []);
  items.forEach((item, index) => {
    columns[index % colCount].push(item);
  });
  return columns;
};
