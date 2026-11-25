"use client";

import Link from "next/link";
import { Activity, BadgeCheck, Calculator, ChevronRight, CircleDollarSign, MapPinned, Radio, Satellite, Sprout, Truck, Wheat } from "lucide-react";
import {GeoMap} from "./geo-map";
import {useHotspots} from "./use-hotspots";
import {useLanguage} from "./language";
import {stamp} from "./net";

export function Home() {
  const {t}=useLanguage();
  const {feed,error}=useHotspots();
  const newest=feed?.observations[0]?.observedAt;
  const steps=[
    {Icon:Wheat,title:t("Add your harvest","अपनी फसल जोड़ें","ਆਪਣੀ ਫ਼ਸਲ ਜੋੜੋ"),description:t("Tell us your crop, location and how much residue you have.","फसल, जगह और बचे अवशेष की मात्रा बताएँ।","ਫ਼ਸਲ, ਥਾਂ ਅਤੇ ਬਚੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਦੀ ਮਾਤਰਾ ਦੱਸੋ।")},
    {Icon:CircleDollarSign,title:t("Find a buyer","खरीदार खोजें","ਖਰੀਦਦਾਰ ਲੱਭੋ"),description:t("See buyer demand and compare what you could earn.","खरीदारों की माँग और अपनी संभावित कमाई देखें।","ਖਰੀਦਦਾਰਾਂ ਦੀ ਮੰਗ ਅਤੇ ਆਪਣੀ ਸੰਭਾਵਿਤ ਕਮਾਈ ਵੇਖੋ।")},
    {Icon:Truck,title:t("Track collection","उठान की स्थिति देखें","ਚੁਕਾਈ ਦੀ ਸਥਿਤੀ ਵੇਖੋ"),description:t("Follow your pickup from booking to delivery.","बुकिंग से डिलीवरी तक उठान की जानकारी देखें।","ਬੁਕਿੰਗ ਤੋਂ ਡਿਲੀਵਰੀ ਤੱਕ ਚੁਕਾਈ ਦੀ ਜਾਣਕਾਰੀ ਵੇਖੋ।")},
  ];
  return <>
    <section className="hero"><div className="container hero-grid">
      <div className="hero-copy"><div className="hero-kicker"><span/> {t("From Indian fields to industry","भारत के खेतों से उद्योग तक","ਭਾਰਤ ਦੇ ਖੇਤਾਂ ਤੋਂ ਉਦਯੋਗ ਤੱਕ")}</div>
      <h1>{t("A better future for","हर फसल का","ਹਰ ਫ਼ਸਲ ਦਾ")} <em>{t("every harvest.","बेहतर भविष्य।","ਬਿਹਤਰ ਭਵਿੱਖ।")}</em></h1>
      <p>{t("Sell your crop residue, find buyers across India, and follow your pickup in one place.","फसल के अवशेष बेचें, पूरे भारत में खरीदार खोजें और उठान की स्थिति एक जगह देखें।","ਫ਼ਸਲ ਦੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਵੇਚੋ, ਭਾਰਤ ਭਰ ਵਿੱਚ ਖਰੀਦਦਾਰ ਲੱਭੋ ਅਤੇ ਚੁਕਾਈ ਦੀ ਸਥਿਤੀ ਇੱਕੋ ਥਾਂ ਵੇਖੋ।")}</p>
      <div className="hero-actions"><Link className="button button-lime" href="/sign-in?join=farmer"><Sprout size={19}/>{t("I’m a farmer","मैं किसान हूँ","ਮੈਂ ਕਿਸਾਨ ਹਾਂ")}</Link><Link className="button button-ghost" href="/sign-in?join=buyer">{t("I’m a buyer","मैं खरीदार हूँ","ਮੈਂ ਖਰੀਦਦਾਰ ਹਾਂ")}</Link></div>
      </div>
      <div className="hero-map"><div className="map-card-head"><div className="map-heading"><span className="map-icon"><Satellite size={19}/></span><div><strong>{t("India field intelligence","भारत की खेत जानकारी","ਭਾਰਤ ਦੇ ਖੇਤਾਂ ਦੀ ਜਾਣਕਾਰੀ")}</strong><small>{feed?.source ?? "NASA FIRMS · VIIRS"}</small></div></div><span className={feed&&!error?"live-chip":"live-chip offline"}><i/>{feed&&!error?"Near real time":error?"Feed unavailable":"Connecting"}</span></div>
        <GeoMap observations={feed?.observations ?? []} compact/>
        <div className="map-card-foot"><div>{feed?<><strong>{feed.observations.length.toLocaleString("en-IN")}</strong> {t("thermal detections","ताप संकेत","ਤਾਪ ਸੰਕੇਤ")}</>:<span>{error?t("Try again in the live map","लाइव नक्शे में फिर प्रयास करें","ਲਾਈਵ ਨਕਸ਼ੇ ਵਿੱਚ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ"):t("Loading observations…","उपग्रह डेटा लोड हो रहा है…","ਸੈਟੇਲਾਈਟ ਡਾਟਾ ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ…")}</span>}{newest&&<small>{t("Latest detection","नवीनतम संकेत","ਤਾਜ਼ਾ ਸੰਕੇਤ")} {stamp(newest)} IST</small>}</div><Link href="/intelligence">{t("Open live map","लाइव नक्शा खोलें","ਲਾਈਵ ਨਕਸ਼ਾ ਖੋਲ੍ਹੋ")}<ChevronRight size={16}/></Link></div>
      </div>
    </div></section>
    <section className="quick-strip"><div className="container quick-inner"><Link href="/calculator"><Calculator size={20}/><span>{t("Estimate your earnings","अपनी कमाई का अनुमान लगाएँ","ਆਪਣੀ ਕਮਾਈ ਦਾ ਅੰਦਾਜ਼ਾ ਲਗਾਓ")}</span><ChevronRight size={17}/></Link><Link href="/intelligence"><MapPinned size={20}/><span>{t("Search your village","अपना गाँव खोजें","ਆਪਣਾ ਪਿੰਡ ਲੱਭੋ")}</span><ChevronRight size={17}/></Link><Link href="/verify"><BadgeCheck size={20}/><span>{t("Check a certificate","प्रमाणपत्र जाँचें","ਸਰਟੀਫਿਕੇਟ ਜਾਂਚੋ")}</span><ChevronRight size={17}/></Link></div></section>
    <section className="container section how"><div className="section-eyebrow"><Activity size={16}/>{t("How it works","कैसे काम करता है","ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ")}</div><h2>{t("Your next harvest, sorted.","अगली फसल की तैयारी।","ਅਗਲੀ ਫ਼ਸਲ ਦੀ ਤਿਆਰੀ।")}</h2>
      <div className="three-up">{steps.map(({Icon,title,description})=><article className="step" key={title}><span className="step-icon"><Icon size={24}/></span><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
    <section className="container section innovation-showcase">
      <div className="section-eyebrow">Innovation lab</div>
      <h2>Protect the value of every residue sale</h2>
      <article className="panel padded"><h3>Weather-aware collection priority</h3><p className="muted">Combine a live rain forecast, stack moisture, storage age and truck capacity. See which lots to collect first, why they take priority and what remains uncollected.</p><Link className="button button-dark" href="/innovations#collection-priority">Build a collection plan</Link></article>
      <div className="innovation-inputs">
        <article className="panel padded"><h3>Pickup Rescue Drill</h3><p className="muted">See how a cancelled truckload can be split across backup buyers before the collection window closes. Compare tonnes rescued and estimated net earnings.</p><Link className="button button-white" href="/innovations#pickup-rescue">Try the rescue drill</Link></article>
        <article className="panel padded"><h3>Blind Weigh-In</h3><p className="muted">Lock independent farmer and buyer readings before revealing them together. Spot dry-weight discrepancies and download a receipt containing both commitments.</p><Link className="button button-white" href="/innovations#blind-weigh-in">Try the blind weigh-in</Link></article>
      </div>
    </section>
    <section className="container section home-bottom"><div><div className="section-eyebrow"><Radio size={16}/> {t("Field intelligence","खेत की जानकारी","ਖੇਤ ਦੀ ਜਾਣਕਾਰੀ")}</div><h2>{t("See what’s happening near your fields.","अपने खेतों के आसपास की जानकारी देखें।","ਆਪਣੇ ਖੇਤਾਂ ਦੇ ਨੇੜੇ ਦੀ ਜਾਣਕਾਰੀ ਵੇਖੋ।")}</h2><p>{t("Search across India for current weather, recent satellite observations and nearby thermal detections.","मौसम, उपग्रह अवलोकन और ताप संकेतों के लिए पूरे भारत में खोजें।","ਮੌਸਮ, ਸੈਟੇਲਾਈਟ ਨਿਰੀਖਣ ਅਤੇ ਤਾਪ ਸੰਕੇਤਾਂ ਲਈ ਪੂਰੇ ਭਾਰਤ ਵਿੱਚ ਖੋਜੋ।")}</p></div><Link className="button button-dark" href="/intelligence">{t("Explore the live map","लाइव नक्शा देखें","ਲਾਈਵ ਨਕਸ਼ਾ ਵੇਖੋ")}</Link></section>
  </>;
}
