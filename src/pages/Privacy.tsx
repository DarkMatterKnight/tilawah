import { useLang } from '@/lib/router'

/** What the website and the Android app do with people's data, in plain words. */
const TEXT: Record<'en' | 'ar', { title: string; intro: string; parts: [string, string[]][] }> = {
  en: {
    title: 'Privacy',
    intro: 'This covers the Tilawah website and the Tilawah app for Android. There are no accounts and no ads, and nothing you do is sold or shared with advertisers.',
    parts: [
      [
        'What stays on your device',
        [
          'Your settings, saved surahs, khatam, reviews and listening history.',
          'In the app: recordings of your own recitation, and a teacher’s notebook with its students and lessons. We never receive them. They leave the phone only if you share them.',
          'If backup is turned on in your phone’s settings, Android may copy the app’s settings, progress and notebook to your own Google account. Recordings of your voice are not included.',
        ],
      ],
      [
        'What is fetched from the internet',
        [
          'Recordings and verse times come from mp3quran.net, and the fonts of the Mushaf pages from the Quran Foundation. Pictures in the app come from this website. As with any page on the internet, those servers see your IP address and what was asked for.',
          'This website is delivered by Cloudflare, which may count visits without cookies. The app contains no analytics at all.',
        ],
      ],
      [
        'Permissions in the app',
        [
          'Location, only if you ask for prayer times. It is approximate, used on the phone to work out the times, and never sent anywhere.',
          'Microphone, only while you press record.',
          'Notifications, for the player and for the daily reminder if you turn it on.',
        ],
      ],
      ['Prayer times on the website', ['If you choose a place here, its name or approximate position is sent to aladhan.com to get the times.']],
      ['Deleting your data', ['Delete the app, or clear this site’s data in your browser. There is nothing of yours left anywhere else for us to delete.']],
      ['Questions', ['Open an issue at github.com/DarkMatterKnight/tilawah. Last changed on 1 January 2027.']],
    ],
  },
  ar: {
    title: 'الخصوصية',
    intro: 'تشمل هذه الصفحة موقع تلاوة وتطبيق تلاوة على أندرويد. لا حسابات ولا إعلانات، ولا يُباع شيء مما تفعله ولا يُشارَك مع المعلنين.',
    parts: [
      [
        'ما يبقى على جهازك',
        [
          'إعداداتك والسور المحفوظة والختمة والمراجعة وسجل الاستماع.',
          'وفي التطبيق: تسجيلات تلاوتك، ودفتر المعلّم بطلابه ودروسه. لا يصلنا منها شيء، ولا تخرج من الهاتف إلا إذا شاركتها بنفسك.',
          'إذا كان النسخ الاحتياطي مفعّلاً في هاتفك فقد ينسخ أندرويد الإعدادات والتقدم والدفتر إلى حسابك أنت في جوجل. ولا يشمل ذلك تسجيلات صوتك.',
        ],
      ],
      [
        'ما يُجلب من الإنترنت',
        [
          'التلاوات وتوقيت الآيات من المكتبة الصوتية للقرآن الكريم، وخطوط صفحات المصحف من مؤسسة القرآن، وصور القرّاء في التطبيق من هذا الموقع. وكأي صفحة على الإنترنت ترى هذه الخوادم عنوان اتصالك وما طُلب منها.',
          'تقدّم هذا الموقع شركة كلاودفلير، وقد تعدّ الزيارات دون ملفات تعريف الارتباط. أما التطبيق فلا يحتوي على أي أداة إحصاء.',
        ],
      ],
      [
        'أذونات التطبيق',
        [
          'الموقع الجغرافي: فقط إذا طلبت مواقيت الصلاة. وهو تقريبي، ويُستخدم على الهاتف لحساب المواقيت، ولا يُرسل إلى أي جهة.',
          'الميكروفون: فقط أثناء ضغطك على التسجيل.',
          'الإشعارات: للمشغّل وللتذكير اليومي إذا فعّلته.',
        ],
      ],
      ['مواقيت الصلاة في الموقع', ['إذا اخترت مكاناً هنا أُرسل اسمه أو موضعه التقريبي إلى موقع الأذان لجلب المواقيت.']],
      ['حذف بياناتك', ['احذف التطبيق، أو امسح بيانات هذا الموقع من متصفحك. لا يبقى لك شيء في أي مكان آخر حتى نحذفه.']],
      ['للاستفسار', ['اكتب لنا في صفحة الشيفرة المصدرية، ورابطها في صفحة «عن الموقع والمصادر». آخر تعديل في ١ يناير ٢٠٢٧.']],
    ],
  },
}

export function Privacy() {
  const { lang } = useLang()
  const text = TEXT[lang]
  return (
    <div className="max-w-[42rem] leading-relaxed">
      <h1 className="mb-5 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{text.title}</h1>
      <p>{text.intro}</p>
      {text.parts.map(([title, lines]) => (
        <section key={title} className="mt-8">
          <h2 className="text-xl font-semibold">{title}</h2>
          {lines.map((line) => (
            <p key={line} className="mt-2">
              {line}
            </p>
          ))}
        </section>
      ))}
    </div>
  )
}
