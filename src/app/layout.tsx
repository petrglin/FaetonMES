import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { DemoDialog } from "@/components/demo-dialog";
import Script from "next/script";

const bahnschrift = localFont({
  src: "../fonts/bahnschrift.ttf",
  variable: "--font-bahnschrift",
  weight: "300 700",
  style: "normal",
  display: "swap",
});

const yandexMetrikaId = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID?.trim();
const hasYandexMetrikaId = Boolean(yandexMetrikaId && /^\d+$/.test(yandexMetrikaId));

export const metadata: Metadata = {
  title: "FaetonMES — MES-система для управления деревообрабатывающими и мебельными предприятиями",
  description: "Возможности и типовые решения FaetonMES для мебельной индустрии",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" id="top" className={bahnschrift.variable}>
      <body>
        {hasYandexMetrikaId && yandexMetrikaId ? (
          <>
            <Script id="yandex-metrika" strategy="afterInteractive">
              {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r)return;}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js?id=${yandexMetrikaId}","ym");ym(${yandexMetrikaId},"init",{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});`}
            </Script>
            <noscript>
              <div>
                <img
                  src={`https://mc.yandex.ru/watch/${yandexMetrikaId}`}
                  style={{ position: "absolute", left: "-9999px" }}
                  alt=""
                />
              </div>
            </noscript>
          </>
        ) : null}
        <SiteHeader />
        {children}
        <SiteFooter />
        <DemoDialog />
      </body>
    </html>
  );
}
