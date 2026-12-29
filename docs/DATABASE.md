# مخطط قاعدة بيانات أكاديمية مدرك

العملة الأساسية هي الريال العُماني، والمبالغ المالية تُحفظ بنوع `Decimal` بثلاث منازل عشرية.

## المجموعات الرئيسية

- الهوية والصلاحيات: `User`, `AuthSession`, `PasswordResetToken`, `OtpChallenge`, `RateLimitBucket`
- الأسرة والطلاب: `ParentProfile`, `StudentProfile`, `ParentStudent`, `ConsentRecord`
- المعلمون: `TeacherApplication`, `TeacherProfile`, `TeacherContract`, `TeacherPayout`
- الأكاديمي: `Program`, `LearningLevel`, `LevelPlacement`, `Course`, `Curriculum`, `CurriculumUnit`, `Lesson`
- التشغيل: `LearningGroup`, `Enrollment`, `GroupSchedule`, `LearningSession`, `Attendance`
- الحفظ والتقييم: `MemorizationPlan`, `MemorizationRecord`, `AudioRecording`, `Homework`, `Assessment`, `Certificate`
- المال: `Invoice`, `InvoiceItem`, `Payment`, `Refund`, `Subscription`, `PaymentWebhookEvent`
- التحفيز والانضباط: `RewardEvent`, `BehaviorEvent`
- الفصول: `VideoRoom`, `VideoRoomParticipant`
- التواصل والملفات: `Notification`, `NotificationDelivery`, `FileAsset`, `FileAccessLog`, `ActivityLog`

## قواعد مهمة

- اختيار المستوى يُحفظ في `LevelPlacement` ولا يغيّر المستوى المعتمد تلقائياً إذا اختلفت التوصية.
- تسجيل الكورس المدفوع يبقى `PENDING` حتى تأكيد الدفع.
- أحداث الدفع تُحفظ في `PaymentWebhookEvent` لمنع التكرار.
- موافقة ولي الأمر سجل مستقل يحدد النوع والغرض ونسخة السياسة وتاريخ المنح أو السحب.
