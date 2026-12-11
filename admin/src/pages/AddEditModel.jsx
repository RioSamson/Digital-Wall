import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { addDoc, collection, doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";

export default function AddEditModel() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [credentialRef, setCredentialRef] = useState("BASETEN_API_KEY");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    getDoc(doc(db, "AIModels", id)).then(snapshot => {
      if (!active || !snapshot.exists()) return;
      const model = snapshot.data();
      setName(model.name || ""); setUrl(model.url || ""); setCredentialRef(model.credentialRef || "BASETEN_API_KEY");
    }).catch(() => { if (active) setError("Unable to load this model."); });
    return () => { active = false; };
  }, [id]);
  async function submit(event) {
    event.preventDefault(); setError("");
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(credentialRef) || !/^https:\/\/[a-z0-9.-]+\.baseten\.co\/[a-zA-Z0-9/_-]+$/.test(url)) {
      setError("Use an HTTPS Baseten endpoint and a server environment variable name."); return;
    }
    setSaving(true);
    try {
      const model = { name: name.trim(), url, credentialRef };
      if (id) await setDoc(doc(db, "AIModels", id), model);
      else await addDoc(collection(db, "AIModels"), model);
      navigate("/manage-ai");
    } catch { setError("Unable to save this model."); }
    finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="flex flex-col gap-4 p-8 max-w-xl w-full">
    <h1>{id ? "Edit model" : "Add model"}</h1>
    <label>Model name<input className="text-black block w-full" required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
    <label>HTTPS Baseten endpoint<input className="text-black block w-full" required type="url" maxLength={500} value={url} onChange={e => setUrl(e.target.value)} /></label>
    <label>Server credential variable<input className="text-black block w-full" required maxLength={64} value={credentialRef} onChange={e => setCredentialRef(e.target.value)} /></label>
    <p>Enter only the variable name. Configure its secret value on the backend. Model metadata does not enable AI inference.</p>
    {error && <p role="alert">{error}</p>}
    <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save model"}</button>
    <button type="button" onClick={() => navigate("/manage-ai")}>Back</button>
  </form>;
}
