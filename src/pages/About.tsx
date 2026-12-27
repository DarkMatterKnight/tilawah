import { PORTRAITS } from '@/data/portraits'
import { findReciter } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'

const A = ({ href, children }: { href: string; children: string }) => (
  <a className="font-medium text-accent underline underline-offset-4" href={href} rel="noopener">
    {children}
  </a>
)

export function About() {
  const { lang, t } = useLang()
  const ar = lang === 'ar'
  return (
    <div className="max-w-[42rem] leading-relaxed">
      <h1 className="mb-5 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('about')}</h1>
      {ar ? (
        <p>
          تلاوة موقع مجاني مفتوح المصدر للاستماع إلى القرآن الكريم وقراءته. لا يحتاج إلى حساب ولا يعرض إعلانات. تُحفظ اختياراتك على جهازك وحده.{' '}
          <A href="https://github.com/DarkMatterKnight/tilawah">الشيفرة المصدرية</A>
        </p>
      ) : (
        <p>
          Tilawah is a free, open-source place to listen to the Quran and read it. There is no account and there are no ads. What you save stays on
          your device. <A href="https://github.com/DarkMatterKnight/tilawah">Source code</A>
        </p>
      )}
      <dl className="mt-8 grid gap-6">
        <div>
          <dt className="font-semibold">{ar ? 'نص القرآن' : 'Quran text'}</dt>
          <dd>
            {ar ? (
              <>
                النص العثماني من <A href="https://tanzil.net">مشروع تنزيل</A>، منشور كما هو برخصة المشاع الإبداعي ٣٫٠. تُطابَق كل آية مع نص{' '}
                <A href="https://quran.com">موقع القرآن الكريم</A> قبل نشر أي تحديث.
              </>
            ) : (
              <>
                Uthmani text from the <A href="https://tanzil.net">Tanzil Project</A>, used unchanged under CC BY 3.0. Every verse is checked against
                the text on <A href="https://quran.com">quran.com</A> before each update is published.
              </>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{ar ? 'صفحات المصحف' : 'Mushaf pages'}</dt>
          <dd>
            {ar ? (
              <>
                مصحف المدينة، طبعة ١٤٢١هـ، بخطوط مجمع الملك فهد لطباعة المصحف الشريف. تُحمَّل الخطوط من{' '}
                <A href="https://quran.foundation">مؤسسة القرآن</A> عند فتح الصفحة.
              </>
            ) : (
              <>
                The Madinah Mushaf, 1421 AH edition, in the lettering of the King Fahd Quran Printing Complex. Each page's font is loaded from{' '}
                <A href="https://quran.foundation">Quran Foundation</A> when you open it.
              </>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{ar ? 'الترجمة' : 'Translation'}</dt>
          <dd>{ar ? 'ترجمة صحيح إنترناشونال إلى الإنجليزية، كما ينشرها موقع القرآن الكريم.' : 'Saheeh International, as published on quran.com.'}</dd>
        </div>
        <div>
          <dt className="font-semibold">{ar ? 'التلاوات وتوقيت الآيات' : 'Recordings and verse timings'}</dt>
          <dd>
            <A href="https://www.mp3quran.net">mp3quran.net</A>
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{ar ? 'مواقيت الصلاة' : 'Prayer times'}</dt>
          <dd>
            {ar ? (
              <>
                من <A href="https://aladhan.com">aladhan.com</A>. يُرسل موقعك إليه، وإلى bigdatacloud.com لمعرفة اسم مدينتك، فقط إذا اخترت مشاركته.
              </>
            ) : (
              <>
                From <A href="https://aladhan.com">aladhan.com</A>. Your location is sent there, and to bigdatacloud.com to look up your city's name,
                only if you choose to share it.
              </>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{ar ? 'صور القرّاء' : 'Portraits'}</dt>
          <dd>
            <p>
              {ar ? (
                <>
                  معظم الصور من تطبيق <A href="https://github.com/thebayaan/Bayaan">بيان</A> مفتوح المصدر، مع اقتصاصها. لا يذكر التطبيق أسماء المصوّرين.
                  لتغيير صورة أو إزالتها، <A href="https://github.com/DarkMatterKnight/tilawah/issues">راسلنا هنا</A>.
                </>
              ) : (
                <>
                  Most photos come from the open-source app <A href="https://github.com/thebayaan/Bayaan">Bayaan</A>, cropped. It doesn't name the
                  photographers. To have a photo changed or removed, <A href="https://github.com/DarkMatterKnight/tilawah/issues">tell us here</A>.
                </>
              )}
            </p>
            <p className="mt-3">{ar ? 'وهذه من ويكيميديا كومنز، مع اقتصاصها:' : 'These are from Wikimedia Commons, cropped:'}</p>
            <ul className="mt-2 grid gap-1 text-sm">
              {Object.entries(PORTRAITS).map(([id, p]) => (
                <li key={id}>
                  <Link className="font-medium underline underline-offset-4" to={`/reciter/${id}`}>
                    {findReciter(Number(id))?.name[lang]}
                  </Link>
                  {ar ? '، ' : ', '}
                  <a className="text-soft underline underline-offset-4" href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file)}`} rel="noopener">
                    <bdi>{p.author}</bdi>, <bdi>{p.license}</bdi>
                  </a>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{ar ? 'الأغلفة المتحركة' : 'Moving covers'}</dt>
          <dd>
            {ar ? 'مبنية بمكوّنات ' : 'Built with components from '}
            <A href="https://reactbits.dev">React Bits</A>
          </dd>
        </div>
      </dl>
    </div>
  )
}
