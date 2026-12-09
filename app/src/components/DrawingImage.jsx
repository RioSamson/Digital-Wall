import React, { useEffect, useState } from "react";
import { getBlob, ref } from "firebase/storage";
import { storage } from "../firebase/firebase";
export default function DrawingImage({ src, alt, ...props }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let active = true,
      objectUrl;
    setUrl(null);
    if (
      typeof src !== "string" ||
      !/^drawings\/[^/]+\/[^/]+\/(original|enhanced)\.png$/.test(src)
    )
      return;
    getBlob(ref(storage, src), 5 * 1024 * 1024)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(
          new Blob([blob], { type: "image/png" }),
        );
        setUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);
  return url ? (
    <img src={url} alt={alt} {...props} onError={() => setUrl(null)} />
  ) : null;
}
