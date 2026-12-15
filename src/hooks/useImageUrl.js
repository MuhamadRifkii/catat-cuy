import { useEffect, useState } from "react";

export const useImageUrl = (image) => {
  const [src, setSrc] = useState(() => (image?.url ? image.url : ""));

  useEffect(() => {
    if (!image) {
      setSrc("");
      return;
    }

    if (image.blob instanceof Blob) {
      const objectUrl = URL.createObjectURL(image.blob);
      setSrc(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }

    setSrc(image.url || "");
  }, [image?.clientId, image?.blob, image?.url]);

  return src;
};
