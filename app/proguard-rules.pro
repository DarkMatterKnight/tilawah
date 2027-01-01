# The libraries bring their own rules. Line numbers stay, so a crash report can be read.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
# The widget library schedules its work through WorkManager, whose database is created by name.
# Without this the released app stops at launch, and only the released one.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
