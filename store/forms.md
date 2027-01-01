# Answers for the Play Console forms

| Question | Answer |
|---|---|
| App or game, free or paid | App, free. It can't be made paid later. |
| Category | Books & Reference |
| Privacy policy | https://quran.4ys.org/privacy |
| Ads | No |
| Access | Everything works without signing in |
| Content rating | Reference app; "no" to violence, sexual content, gambling, user content sharing |
| Target age | 13 and over. Choosing under 13 brings the Families rules and another review. |
| News, health, finance, government | No |
| Advertising ID | Not used |

## Data safety

- **Does the app collect or share data?** No. "Collect" means sending it off the phone to the developer, and nothing is.
  - Location is approximate and used only on the phone.
  - Voice recordings and the teacher's notebook stay on the phone. Sharing one is the person's own action.
- **Encrypted in transit:** everything the app fetches uses HTTPS.

## Permissions

| Permission | Why |
|---|---|
| `FOREGROUND_SERVICE_MEDIA_PLAYBACK` | Reciting with the screen off. The form asks for a short video: play a surah, lock the phone, show that it continues. |
| `RECORD_AUDIO` | Recording one's own recitation, only after pressing record |
| `ACCESS_COARSE_LOCATION` | Prayer times, only when asked for |
| `POST_NOTIFICATIONS` | The player and the optional daily reminder |

## Photos of reciters

The app contains 12 freely licensed photos, credited under "About". The others are loaded from the website, and who owns them isn't certain.
If Google or an owner objects, delete the photo from the website and it is gone from the app too. To remove them all, empty `app/src/main/assets/portraits.json`.
