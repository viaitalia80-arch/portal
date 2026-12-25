/* Via Italia – Arabic version of the client pages (home, application, account).
 * The pages are written in English. When Arabic is on, this script switches the page to
 * right-to-left and replaces each English text with its Arabic translation below, including
 * text the page adds later (steps, messages, errors). Form values stay in English, so the
 * admin dashboard and the database never change.
 * To change a translation, edit the Arabic on the right. To translate a new English text,
 * add a line with the exact English on the left. */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'vi-lang';

  var AR = {
    /* Page titles and header */
    'Via Italia – Services & Pricing': 'Via Italia – الخدمات والأسعار',
    'Via Italia – Application': 'Via Italia – طلب التقديم',
    'Via Italia – My account': 'Via Italia – حسابي',
    'Study & visa consulting': 'استشارات الدراسة والتأشيرة',
    'Services': 'الخدمات',
    'How it works': 'كيف نعمل',
    'Documents': 'المستندات',
    'Payment policy': 'سياسة الدفع',
    'My account': 'حسابي',
    'Start application': 'ابدأ التقديم',
    'Services & prices': 'الخدمات والأسعار',
    'Staff login': 'دخول الموظفين',
    'Via Italia · Study in Italy, step by step': 'Via Italia · ادرس في إيطاليا خطوة بخطوة',
    'Payment & Refund Policy': 'سياسة الدفع والاسترداد',
    'Read the Payment & Refund Policy': 'اقرأ سياسة الدفع والاسترداد',
    'Close': 'إغلاق',
    'I accept the policy': 'أوافق على السياسة',

    /* Home page */
    'Study in Italy': 'ادرس في إيطاليا',
    'From visas to universities,': 'من التأشيرة للجامعة،',
    'your Italian journey starts here with us!': 'رحلتك لإيطاليا بتبدأ من هنا معانا!',
    'We help students from Egypt find the right university, apply for scholarships, get the study visa and settle in. One team stays with you, from your first form to your first weeks in Italy.': 'بنساعد الطلاب من مصر يلاقوا الجامعة المناسبة، ويقدّموا على المنح، ويطلّعوا تأشيرة الدراسة، ويستقروا هناك. فريق واحد معاك من أول استمارة لحد أول أسابيع ليك في إيطاليا.',
    'See services & prices': 'شوف الخدمات والأسعار',
    'Start your application': 'ابدأ طلبك',
    'Fixed prices in EUR & EGP': 'أسعار ثابتة باليورو والجنيه',
    'Pay easily by InstaPay': 'ادفع بسهولة بإنستاباي',
    'Follow every step online': 'تابع كل خطوة أونلاين',
    'How payment works': 'طريقة الدفع',
    'Choose your service': 'اختر خدمتك',
    'Pay with InstaPay': 'ادفع عبر إنستاباي',
    'The InstaPay link is in your application form.': 'هتلاقي رابط إنستاباي في استمارة التقديم.',
    'Upload the screenshot': 'ارفع صورة التحويل',
    'We check it and message you on WhatsApp.': 'بنراجعها ونكلمك على واتساب.',
    'EGP prices are fixed: no exchange-rate surprises.': 'الأسعار بالجنيه ثابتة: من غير مفاجآت في سعر الصرف.',
    'Services & pricing': 'الخدمات والأسعار',
    'Pick just what you need, or let us take care of everything with the Complete Package.': 'اختار اللي محتاجه بس، أو سيب علينا كل حاجة مع الباقة الكاملة.',
    'Four simple steps. You always know where you are and what comes next.': 'أربع خطوات بسيطة. دايماً عارف إنت فين وإيه اللي جاي.',
    'Pick one service or the Complete Package. Prices are fixed in euros and Egyptian pounds.': 'اختار خدمة واحدة أو الباقة الكاملة. الأسعار ثابتة باليورو والجنيه.',
    'Apply & pay': 'قدّم وادفع',
    'Fill in the form, pay by InstaPay and upload the screenshot. Your documents can come now or later.': 'املا الاستمارة، وادفع بإنستاباي، وارفع صورة التحويل. المستندات ممكن دلوقتي أو بعدين.',
    'We review your file': 'نراجع ملفك',
    'We check every document and message you on WhatsApp if something needs fixing.': 'بنراجع كل مستند ونكلمك على واتساب لو فيه حاجة محتاجة تتعدل.',
    'Admission & visa': 'القبول والتأشيرة',
    'We send your applications, follow your scholarship and get your visa file ready with you.': 'بنقدّم طلباتك، ونتابع المنحة، ونجهّز ملف التأشيرة معاك.',
    'Documents you will need': 'المستندات اللي هتحتاجها',
    'PDF, JPG or PNG, up to 10 MB each. Missing something? No problem: start with the front and back of your national ID, and add the rest later from your account.': 'ملفات PDF أو JPG أو PNG، بحد أقصى 10 ميجابايت للملف. ناقصك حاجة؟ مفيش مشكلة: ابدأ بوش وضهر البطاقة، وضيف الباقي بعدين من حسابك.',
    'Clear': 'مسح',
    'Start application →': 'ابدأ التقديم ←',
    'Prices could not be loaded. Please refresh the page.': 'تعذّر تحميل الأسعار. يرجى تحديث الصفحة.',
    'Required': 'مطلوب',
    'Males': 'للذكور',
    'If uploading later': 'عند الرفع لاحقاً',
    'Optional': 'اختياري',
    'EUR': 'يورو',
    'fixed': 'ثابت',
    'Select service': 'اختر الخدمة',
    'Combine with other services': 'اجمعها مع خدمات أخرى',
    'Best value': 'الأفضل قيمة',
    'All services': 'كل الخدمات',
    'Complete Package': 'الباقة الكاملة',
    'University admission, scholarship applications and the full visa service, with one advisor following your file from start to arrival in Italy.': 'القبول الجامعي، والتقديم على المنح، وخدمة التأشيرة الكاملة، مع مستشار واحد متابع ملفك من الأول لحد ما توصل إيطاليا.',
    'Everything in University Admission': 'كل ما تشمله خدمة القبول الجامعي',
    'Everything in Scholarship Admission': 'كل ما تشمله خدمة المنح الدراسية',
    'Everything in Visa Service & Assistance': 'كل ما تشمله خدمة التأشيرة والمساعدة',
    'One dedicated advisor for your whole file': 'مستشار مخصص لملفك بالكامل',
    'Priority document review': 'أولوية في مراجعة المستندات',
    'Choose the Complete Package': 'اختر الباقة الكاملة',

    'From visas to universities, your Italian journey starts here with us!': 'من التأشيرة للجامعة، رحلتك لإيطاليا بتبدأ من هنا معانا!',
    'Ready to study in Italy?': 'جاهز تدرس في إيطاليا؟',
    'Fill in the form at your own pace. Your answers are saved as you go, and we are with you at every step.': 'املا الاستمارة على راحتك. إجاباتك بتتحفظ أول بأول، وإحنا معاك في كل خطوة.',
    'Your application is in!': 'طلبك وصلنا!',

    /* Services */
    'University Admission': 'القبول الجامعي',
    'Scholarship Admission': 'المنح الدراسية',
    'Visa Service & Assistance in Italy': 'خدمة التأشيرة والمساعدة في إيطاليا',
    'We find the right programmes for you and take care of your applications from start to finish.': 'بنلاقي لك البرامج المناسبة ونتولى طلباتك من الأول للآخر.',
    'Programme & university shortlist for your profile': 'قائمة مختارة من البرامج والجامعات المناسبة لك',
    'Document check, CV and motivation letter guidance': 'مراجعة المستندات وإرشادات السيرة الذاتية وخطاب الدوافع',
    'Online applications and Universitaly pre-enrolment': 'التقديم الإلكتروني والتسجيل المسبق على Universitaly',
    'Follow-up until your admission letter arrives': 'المتابعة حتى يصلك خطاب القبول',
    'We find the scholarships you can apply for and help you send a strong application on time.': 'بنلاقي المنح اللي تقدر تقدّم عليها ونساعدك تبعت طلب قوي في ميعاده.',
    'Eligibility check for regional (DSU) and university scholarships': 'التحقق من أهليتك لمنح الأقاليم (DSU) ومنح الجامعات',
    'Family income / ISEE document guidance': 'إرشادات مستندات دخل الأسرة / ISEE',
    'Application submission and deadline tracking': 'تقديم الطلبات ومتابعة المواعيد النهائية',
    'Follow-up on results and appeals': 'متابعة النتائج والتظلمات',
    'From your visa file to your first weeks in Italy, we get every step ready with you.': 'من ملف التأشيرة لحد أول أسابيعك في إيطاليا، بنجهّز كل خطوة معاك.',
    'Study visa checklist and full file review': 'قائمة مستندات تأشيرة الدراسة ومراجعة الملف بالكامل',
    'Embassy appointment guidance and interview preparation': 'إرشادات حجز موعد السفارة والتحضير للمقابلة',
    'Residence permit (permesso di soggiorno) help on arrival': 'المساعدة في تصريح الإقامة (permesso di soggiorno) عند الوصول',
    'Codice fiscale and first-week assistance in Italy': 'الرقم الضريبي (codice fiscale) والمساعدة في أسبوعك الأول في إيطاليا',

    /* Document types */
    'National ID – front': 'بطاقة الرقم القومي – الوجه الأمامي',
    'National ID – back': 'بطاقة الرقم القومي – الوجه الخلفي',
    'Passport (photo page)': 'جواز السفر (صفحة الصورة)',
    'Graduation certificate': 'شهادة التخرج',
    'Stamped transcripts': 'كشوف الدرجات مختومة',
    'English proficiency / MOI letter': 'شهادة إجادة الإنجليزية / خطاب لغة الدراسة (MOI)',
    'CV': 'السيرة الذاتية',
    'Personal photo': 'صورة شخصية',
    'Motivation letter': 'خطاب الدوافع',
    'Recommendation letters': 'خطابات التوصية',
    'Military status certificate': 'شهادة الموقف من التجنيد',
    'Other documents': 'مستندات أخرى',
    'InstaPay payment screenshot': 'صورة تحويل إنستاباي',
    'A clear photo or scan of the front of your national ID card.': 'صورة أو مسح واضح للوجه الأمامي لبطاقة الرقم القومي.',
    'A clear photo or scan of the back of your national ID card.': 'صورة أو مسح واضح للوجه الخلفي لبطاقة الرقم القومي.',
    'Valid for at least 15 months after your intake date.': 'ساري لمدة 15 شهراً على الأقل بعد موعد بدء الدراسة.',
    'Or an expected-graduation letter if you have not graduated yet.': 'أو إفادة بموعد التخرج المتوقع إذا لم تتخرج بعد.',
    'All years, stamped by your university. One PDF with every page.': 'كل السنوات، مختومة من جامعتك. ملف PDF واحد بكل الصفحات.',
    'IELTS, TOEFL, Duolingo, or a Medium of Instruction letter from your university.': 'IELTS أو TOEFL أو Duolingo، أو خطاب من جامعتك يفيد بأن الدراسة كانت بالإنجليزية.',
    'Europass format preferred, in English.': 'يُفضّل بصيغة Europass، باللغة الإنجليزية.',
    'Passport style, white background.': 'مقاس جواز السفر، بخلفية بيضاء.',
    'We can help you write it if you do not have one.': 'يمكننا مساعدتك في كتابته إذا لم يكن لديك.',
    'From professors or employers, signed.': 'من أساتذة أو جهات عمل، موقّعة.',
    'Required for male applicants.': 'مطلوبة للمتقدمين الذكور.',
    'Anything else you think helps your application.': 'أي مستند آخر تراه مفيداً لطلبك.',
    'The confirmation screen of your InstaPay transfer.': 'شاشة تأكيد تحويل إنستاباي.',

    /* Account page */
    'Sign in to your account': 'سجّل الدخول إلى حسابك',
    'Welcome back! Upload your documents and see where your application is.': 'أهلاً بيك تاني! ارفع مستنداتك وشوف طلبك وصل لفين.',
    'Username or email': 'اسم المستخدم أو البريد الإلكتروني',
    'Password': 'كلمة المرور',
    'Sign in': 'تسجيل الدخول',
    'Signing in…': 'جارٍ تسجيل الدخول…',
    'New client?': 'عميل جديد؟',
    'and create your account there.': 'وأنشئ حسابك هناك.',
    'Forgot your password? Contact Via Italia and we will send you a new one.': 'نسيت كلمة المرور؟ تواصل مع Via Italia وسنرسل لك كلمة مرور جديدة.',
    'Forgot your password?': 'نسيت كلمة المرور؟',
    'Message us on WhatsApp': 'راسلنا على واتساب',
    'and we will send you a new one.': 'وسنرسل لك كلمة مرور جديدة.',
    'Your session ended. Please sign in again.': 'انتهت جلستك. يرجى تسجيل الدخول مرة أخرى.',
    'Enter your username and password.': 'أدخل اسم المستخدم وكلمة المرور.',

    /* Application: steps */
    'Personal details': 'البيانات الشخصية',
    'Contact & account': 'التواصل والحساب',
    'Academic background': 'الخلفية الدراسية',
    'Payment': 'الدفع',
    'Review & submit': 'المراجعة والإرسال',
    'Application steps': 'خطوات التقديم',

    /* Application: fields */
    'Full name (as in passport)': 'الاسم الكامل (كما في جواز السفر)',
    'Date of birth': 'تاريخ الميلاد',
    'Gender': 'النوع',
    'Male': 'ذكر',
    'Female': 'أنثى',
    'Nationality': 'الجنسية',
    'City of residence': 'مدينة الإقامة',
    'Email address': 'البريد الإلكتروني',
    'WhatsApp number': 'رقم واتساب',
    'Egyptian numbers like 010 1234 5678 are fine. Other countries: include the country code.': 'الأرقام المصرية مثل 010 1234 5678 مقبولة. للدول الأخرى: أضف كود الدولة.',
    'Other phone (optional)': 'رقم هاتف آخر (اختياري)',
    'Only if different from WhatsApp.': 'فقط إذا كان مختلفاً عن رقم واتساب.',
    'Latest academic qualification': 'آخر مؤهل دراسي',
    'Graduation year (or expected)': 'سنة التخرج (أو المتوقعة)',
    'School / university': 'المدرسة / الجامعة',
    'Major / specialisation': 'التخصص',
    'GPA or grade': 'المعدل أو التقدير',
    'For example 3.4 / 4.0, or Very Good (80%).': 'مثلاً 3.4 / 4.0، أو جيد جداً (80%).',
    'Military status': 'الموقف من التجنيد',
    'English certificate': 'شهادة اللغة الإنجليزية',
    'Score': 'الدرجة',
    'Leave empty if you do not have one yet.': 'اتركها فارغة إذا لم تكن لديك بعد.',
    'Level you want to study': 'المرحلة التي تريد دراستها',
    'Preferred intake': 'موعد البدء المفضل',
    'Programme you want to study': 'البرنامج الذي تريد دراسته',
    'For example: MSc Computer Science, Architecture, Medicine…': 'مثلاً: ماجستير علوم الحاسب، العمارة، الطب…',
    'Target universities (if any)': 'الجامعات المستهدفة (إن وجدت)',
    'For example: Politecnico di Milano, University of Padua. Leave empty if you want our advice.': 'مثلاً: Politecnico di Milano أو جامعة بادوفا. اتركها فارغة إذا أردت نصيحتنا.',
    'Briefly, why do you want to study in Italy?': 'باختصار، لماذا تريد الدراسة في إيطاليا؟',
    'Choose…': 'اختر…',
    'High school (Thanaweya Amma / IGCSE / American)': 'الثانوية (ثانوية عامة / IGCSE / أمريكية)',
    "Bachelor's degree": 'بكالوريوس',
    "Master's degree": 'ماجستير',
    'Other': 'أخرى',
    'Completed': 'أدّى الخدمة',
    'Exempted': 'معفى',
    'Postponed': 'مؤجل',
    'Not determined yet': 'لم يتحدد بعد',
    'MOI letter': 'خطاب لغة الدراسة (MOI)',
    'None yet': 'لا يوجد بعد',
    "Bachelor's": 'بكالوريوس',
    "Master's": 'ماجستير',
    'PhD': 'دكتوراه',
    'Foundation year': 'سنة تأسيسية',
    'Not sure yet': 'لم أحدد بعد',
    'Egyptian': 'مصري',

    /* Application: account bar and summary */
    'Signed in as': 'مسجّل الدخول باسم',
    'Sign out': 'تسجيل الخروج',
    'Already applied?': 'قدّمت من قبل؟',
    'Complete Package discount': 'خصم الباقة الكاملة',
    'Your selection': 'اختيارك',
    'No service selected yet.': 'لم تختر أي خدمة بعد.',
    'Total to pay': 'الإجمالي المطلوب',
    'Confirmed paid:': 'المدفوع المؤكد:',
    'Fixed price in EGP. Pay by InstaPay, or in euros by contacting us.': 'سعر ثابت بالجنيه. ادفع عبر إنستاباي، أو باليورو بالتواصل معنا.',
    'Reference:': 'الرقم المرجعي:',
    'Unpaid': 'غير مدفوع',
    'Partially Paid': 'مدفوع جزئياً',
    'Partial': 'مدفوع جزئياً',
    'Paid in Full': 'مدفوع بالكامل',

    /* Application: step intros and buttons */
    'Use your name exactly as it appears in your passport.': 'اكتب اسمك تماماً كما هو في جواز السفر.',
    'We will send updates on WhatsApp and by email. Your account lets you sign in later to upload documents.': 'سنرسل لك التحديثات على واتساب وبالبريد الإلكتروني. حسابك يتيح لك الدخول لاحقاً لرفع المستندات.',
    'Tell us what you have studied so far and what you dream of studying in Italy.': 'احكي لنا درست إيه لحد دلوقتي وبتحلم تدرس إيه في إيطاليا.',
    'Continue to documents →': 'متابعة إلى المستندات ←',
    'Continue →': 'متابعة ←',
    'Continue to payment →': 'متابعة إلى الدفع ←',
    'Review application →': 'مراجعة الطلب ←',
    '← Back': '→ رجوع',
    '← Services': '→ الخدمات',
    'Saving…': 'جارٍ الحفظ…',
    'Try again': 'حاول مرة أخرى',
    'Sending…': 'جارٍ الإرسال…',
    'Save changes': 'حفظ التغييرات',
    'Submit application': 'إرسال الطلب',

    /* Application: account */
    'Your account:': 'حسابك:',
    '. Sign in with it any time to upload documents.': '. سجّل الدخول به في أي وقت لرفع المستندات.',
    'Create your account': 'أنشئ حسابك',
    'You will use it to sign in later, upload your documents and follow your application.': 'ستستخدمه لتسجيل الدخول لاحقاً، ورفع مستنداتك، ومتابعة طلبك.',
    'Username': 'اسم المستخدم',
    'Letters and numbers, no spaces. Your email address also works.': 'حروف وأرقام بدون مسافات. يمكنك أيضاً استخدام بريدك الإلكتروني.',
    'At least 8 characters.': '8 أحرف على الأقل.',
    'Repeat password': 'أعد كتابة كلمة المرور',
    'At least 3 letters or numbers, no spaces.': '3 حروف أو أرقام على الأقل، بدون مسافات.',
    'Use at least 8 characters.': 'استخدم 8 أحرف على الأقل.',
    'The passwords do not match.': 'كلمتا المرور غير متطابقتين.',
    'Please check this email address.': 'يرجى التأكد من البريد الإلكتروني.',
    'Please check this number.': 'يرجى التأكد من هذا الرقم.',
    'Please check your date of birth.': 'يرجى التأكد من تاريخ الميلاد.',
    'Please choose at least one service.': 'يرجى اختيار خدمة واحدة على الأقل.',
    'To upload your documents later, please upload the front and the back of your national ID now.': 'لرفع مستنداتك لاحقاً، يرجى رفع الوجه الأمامي والخلفي لبطاقة الرقم القومي الآن.',
    'Please wait until the upload finishes.': 'يرجى الانتظار حتى ينتهي الرفع.',
    'Please upload the screenshot of your InstaPay payment, or choose to pay in euros.': 'يرجى رفع صورة تحويل إنستاباي، أو اختيار الدفع باليورو.',

    /* Application: services step */
    'Choose your services': 'اختر خدماتك',
    'Pick one or more. Choose all three and you get the Complete Package price.': 'اختار خدمة أو أكتر. لو اخترت التلاتة هتاخد سعر الباقة الكاملة.',

    /* Application: documents step */
    'When will you upload your documents?': 'متى سترفع مستنداتك؟',
    'Upload my documents now': 'سأرفع مستنداتي الآن',
    'Passport, certificates, transcripts, English, CV…': 'جواز السفر، الشهادات، كشوف الدرجات، الإنجليزية، السيرة الذاتية…',
    'I will upload them later': 'سأرفعها لاحقاً',
    'Upload only the front and back of your national ID now. Add the rest from your account.': 'ارفع وجهي بطاقة الرقم القومي فقط الآن، وأضف الباقي من حسابك.',
    'Required now': 'مطلوب الآن',
    'After you submit, sign in to': 'بعد الإرسال، سجّل الدخول إلى',
    'your account': 'حسابك',
    '(username': '(اسم المستخدم',
    ') whenever your other documents are ready.': ') عندما تكون باقي مستنداتك جاهزة.',
    'whenever your other documents are ready.': 'عندما تكون باقي مستنداتك جاهزة.',
    'Your documents': 'مستنداتك',
    'Upload failed': 'فشل الرفع',
    'Not uploaded': 'لم يُرفع',
    'Payment confirmed': 'تم تأكيد الدفع',
    'Approved': 'مقبول',
    'Waiting for confirmation': 'في انتظار التأكيد',
    'Please upload again': 'يرجى الرفع مرة أخرى',
    'Uploaded ✓': 'تم الرفع ✓',
    'Remove': 'حذف',
    'Note from Via Italia:': 'ملاحظة من Via Italia:',
    'Add another screenshot': 'أضف صورة أخرى',
    'Choose screenshot': 'اختر الصورة',
    'Add another file': 'أضف ملفاً آخر',
    'Choose file': 'اختر ملفاً',
    'Replace file': 'استبدل الملف',
    'Remove this file?': 'حذف هذا الملف؟',
    'First enter the amount you paid in EGP.': 'أدخل أولاً المبلغ الذي دفعته بالجنيه.',

    /* Application: payment step */
    'How will you pay?': 'كيف ستدفع؟',
    'Pay in EGP with InstaPay': 'الدفع بالجنيه عبر إنستاباي',
    'Pay in euros – contact us': 'الدفع باليورو – تواصل معنا',
    'Amount in euros': 'المبلغ باليورو',
    "Don't pay yet. Submit your application and Via Italia will contact you on WhatsApp with the euro payment details.": 'لا تدفع الآن. أرسل طلبك وستتواصل معك Via Italia على واتساب بتفاصيل الدفع باليورو.',
    'Your uploaded payment screenshots': 'صور الدفع التي رفعتها',
    'Remaining balance': 'المبلغ المتبقي',
    'Amount to pay': 'المبلغ المطلوب',
    '1. Pay with InstaPay': '1. ادفع عبر إنستاباي',
    'Pay with InstaPay ↗': 'ادفع عبر إنستاباي ↗',
    'The InstaPay page opens in a new tab. Come back here after you pay.': 'تُفتح صفحة إنستاباي في علامة تبويب جديدة. ارجع إلى هنا بعد الدفع.',
    'Contact Via Italia for the payment details.': 'تواصل مع Via Italia لمعرفة تفاصيل الدفع.',
    '2. Upload the payment screenshot': '2. ارفع صورة التحويل',
    'Amount you paid (EGP)': 'المبلغ الذي دفعته (بالجنيه)',
    'You need to upload at least one payment screenshot to submit your application.': 'يجب رفع صورة دفع واحدة على الأقل لإرسال طلبك.',
    'Pay in Egyptian pounds with InstaPay, or choose euros and we will contact you with the details.': 'ادفع بالجنيه المصري عبر إنستاباي، أو اختر اليورو وسنتواصل معك بالتفاصيل.',

    /* Application: review step */
    'Almost there! Check your details, accept the payment policy and send your application.': 'خلاص قرّبت! راجع بياناتك، ووافق على سياسة الدفع، وابعت طلبك.',
    'Edit': 'تعديل',
    'Selected': 'المختار',
    'Total': 'الإجمالي',
    'Upload': 'الرفع',
    'Later, from my account (ID uploaded now)': 'لاحقاً من حسابي (تم رفع البطاقة الآن)',
    'Now': 'الآن',
    'Later': 'لاحقاً',
    'Missing': 'ناقص',
    'Method': 'طريقة الدفع',
    'InstaPay (EGP)': 'إنستاباي (بالجنيه)',
    'Screenshots': 'صور الدفع',
    'Not needed yet': 'غير مطلوبة الآن',
    'After you submit, we contact you on WhatsApp with the euro payment details.': 'بعد الإرسال، نتواصل معك على واتساب بتفاصيل الدفع باليورو.',
    'We check your InstaPay payment and contact you on WhatsApp.': 'نراجع دفعتك عبر إنستاباي ونتواصل معك على واتساب.',
    'I have read and accept the Via Italia': 'قرأت وأوافق على',
    ', and I confirm that my documents are genuine.': ' الخاصة بـ Via Italia، وأؤكد أن مستنداتي أصلية.',
    'Please accept the Payment & Refund Policy to continue.': 'يرجى الموافقة على سياسة الدفع والاسترداد للمتابعة.',

    /* Application: done */
    'Application received': 'تم استلام طلبك',
    'You chose to pay in euros. We will contact you on WhatsApp with the euro payment details.': 'اخترت الدفع باليورو. سنتواصل معك على واتساب بتفاصيل الدفع باليورو.',
    'We received your payment screenshot. We will check the payment and contact you on WhatsApp.': 'استلمنا صورة الدفع. سنراجع الدفعة ونتواصل معك على واتساب.',
    'Still to upload:': 'ما زال مطلوباً رفع:',
    '. Sign in to your account any time to add them.': '. سجّل الدخول إلى حسابك في أي وقت لإضافتها.',
    'Your username:': 'اسم المستخدم الخاص بك:',
    '. Sign in at': '. سجّل الدخول من',
    'with your password to upload documents and follow your application.': 'بكلمة المرور لرفع المستندات ومتابعة طلبك.',
    'Go to my application': 'اذهب إلى طلبي',
    'Home': 'الرئيسية',
    'We could not load the form. Please refresh the page.': 'تعذّر تحميل النموذج. يرجى تحديث الصفحة.',

    /* Messages from the server */
    'Could not reach the server. Check your connection and try again.': 'تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.',
    'Only PDF, JPG and PNG files are accepted.': 'يُقبل فقط ملفات PDF وJPG وPNG.',
    'This file is empty.': 'هذا الملف فارغ.',
    'Could not read the file.': 'تعذّرت قراءة الملف.',
    'Please choose a username and password for your account.': 'يرجى اختيار اسم مستخدم وكلمة مرور لحسابك.',
    'Enter the amount you paid in EGP.': 'أدخل المبلغ الذي دفعته بالجنيه.',
    'Document not found.': 'المستند غير موجود.',
    'This document was already approved. Contact us to change it.': 'تم قبول هذا المستند بالفعل. تواصل معنا لتغييره.',
    'Please accept the Payment & Refund Policy.': 'يرجى الموافقة على سياسة الدفع والاسترداد.',
    'Please upload the screenshot of your InstaPay payment.': 'يرجى رفع صورة تحويل إنستاباي.',
    'Please upload the front and the back of your national ID.': 'يرجى رفع الوجه الأمامي والخلفي لبطاقة الرقم القومي.',
    'Too many attempts. Please wait 15 minutes and try again.': 'محاولات كثيرة. يرجى الانتظار 15 دقيقة ثم المحاولة مرة أخرى.',
    'Wrong username or password.': 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    'Files must be 10 MB or smaller.': 'يجب ألا يزيد حجم الملف عن 10 ميجابايت.',
    'The upload was incomplete. Please try again.': 'لم يكتمل الرفع. يرجى المحاولة مرة أخرى.',
    'Please check your email address.': 'يرجى التأكد من بريدك الإلكتروني.',
    'Please choose your gender.': 'يرجى اختيار النوع.',
    'Please check the phone number (include the country code).': 'يرجى التأكد من رقم الهاتف (مع كود الدولة).',
    'Username: 3 or more letters or numbers (dots, dashes and @ are fine, no spaces).': 'اسم المستخدم: 3 حروف أو أرقام أو أكثر (النقاط والشرطات و@ مقبولة، بدون مسافات).',
    'Use a password of at least 8 characters.': 'استخدم كلمة مرور من 8 أحرف على الأقل.',
    'This username is already taken. Choose another one, or sign in to your account.': 'اسم المستخدم هذا مستخدم بالفعل. اختر اسماً آخر، أو سجّل الدخول إلى حسابك.',
    'This application link is no longer valid. Please contact Via Italia for a new link.': 'رابط الطلب هذا لم يعد صالحاً. يرجى التواصل مع Via Italia للحصول على رابط جديد.',

    /* Progress timeline */
    'Your progress': 'مراحل طلبك',
    'Next step': 'الخطوة التالية',
    'Application received': 'تم استلام الطلب',
    'Documents checked': 'تمت مراجعة المستندات',
    'Applied to universities': 'تم التقديم للجامعات',
    'Admission letter received': 'تم استلام خطاب القبول',
    'Scholarship application submitted': 'تم تقديم طلب المنحة',
    'Scholarship granted': 'تم الحصول على المنحة',
    'Visa appointment booked': 'تم حجز موعد التأشيرة',
    'Visa granted': 'تم منح التأشيرة',

    /* Password reset */
    'Reset it by email': 'أعد تعيينها عبر البريد الإلكتروني',
    'No access to your email? Contact Via Italia and we will help you.': 'لا يمكنك الوصول إلى بريدك؟ تواصل مع Via Italia وسنساعدك.',
    'No access to your email?': 'لا يمكنك الوصول إلى بريدك؟',
    'and we will help you.': 'وسنساعدك.',
    'Reset your password': 'إعادة تعيين كلمة المرور',
    'Enter your username or the email you used in your application. We will email you a link to choose a new password.': 'أدخل اسم المستخدم أو البريد الإلكتروني الذي استخدمته في طلبك. سنرسل لك رابطاً لاختيار كلمة مرور جديدة.',
    'Send reset link': 'أرسل رابط إعادة التعيين',
    '← Back to sign in': '→ العودة لتسجيل الدخول',
    'Enter your username or email.': 'أدخل اسم المستخدم أو البريد الإلكتروني.',
    'If an account matches, we sent an email with a reset link. It works for 1 hour. Check your spam folder too.': 'إذا وُجد حساب مطابق، فقد أرسلنا رسالة تحتوي على رابط إعادة التعيين. الرابط صالح لمدة ساعة. تحقق من مجلد الرسائل غير المرغوب فيها أيضاً.',
    'Choose a new password': 'اختر كلمة مرور جديدة',
    'New password': 'كلمة المرور الجديدة',
    'Save new password': 'حفظ كلمة المرور الجديدة',
    'Password saved. You are signed in.': 'تم حفظ كلمة المرور. تم تسجيل دخولك.',
    'This reset link has expired or was already used. Please ask for a new one.': 'انتهت صلاحية رابط إعادة التعيين أو تم استخدامه من قبل. يرجى طلب رابط جديد.',

    /* Consultation booking */
    'Email': 'البريد الإلكتروني',
    'Full name': 'الاسم بالكامل',
    'Via Italia – Book a consultation': 'Via Italia – احجز استشارة',
    'Consultation': 'استشارة',
    'Online consultation': 'استشارة أونلاين',
    'Want more information first?': 'محتاج معلومات أكتر الأول؟',
    'Book your personalized consultation for just': 'احجز استشارتك الشخصية مقابل',
    '. Join us on Google Meet, in a small group of maximum 5 people, and ask us everything about studying in Italy.': ' فقط. قابلنا على Google Meet في مجموعة صغيرة بحد أقصى 5 أشخاص، واسألنا عن كل ما يخص الدراسة في إيطاليا.',
    'Answers for your own situation': 'إجابات تناسب حالتك',
    '1 hour online, Sunday to Thursday': 'ساعة أونلاين، من الأحد إلى الخميس',
    'Pay by InstaPay and upload the screenshot': 'ادفع عبر إنستاباي وارفع صورة التحويل',
    '21:00 in Egypt · 20:00 in Italy': '21:00 في مصر · 20:00 في إيطاليا',
    'Book a consultation': 'احجز استشارة',
    'Book your consultation': 'احجز استشارتك',
    'Ask us your questions about studying in Italy: universities, scholarships, the visa and costs. We meet online on Google Meet, in a small group, and answer you personally.': 'اسألنا عن الدراسة في إيطاليا: الجامعات والمنح والتأشيرة والتكاليف. نتقابل أونلاين على Google Meet في مجموعة صغيرة ونجيب على أسئلتك شخصياً.',
    '1 hour': 'ساعة واحدة',
    '1. Choose a time': '1. اختر الموعد',
    '2. Your details': '2. بياناتك',
    '3. Pay and upload the screenshot': '3. ادفع وارفع صورة التحويل',
    'Available times': 'المواعيد المتاحة',
    'There are no free times right now. Message us on WhatsApp and we will help you.': 'لا توجد مواعيد متاحة الآن. راسلنا على واتساب وسنساعدك.',
    'The available times could not be loaded. Please refresh the page.': 'تعذر تحميل المواعيد المتاحة. يرجى تحديث الصفحة.',
    'Full': 'مكتمل',
    '1 place left': 'باقي مكان واحد',
    'We send the Google Meet link here.': 'سنرسل رابط Google Meet إلى هذا البريد.',
    'What would you like to ask? (optional)': 'ما الذي تود أن تسأل عنه؟ (اختياري)',
    'Payment screenshot': 'صورة التحويل',
    'JPG, PNG or PDF, up to 10 MB.': 'صورة JPG أو PNG أو ملف PDF، بحد أقصى 10 MB.',
    'Prefer to pay in euros?': 'تفضّل الدفع باليورو؟',
    'Send my booking': 'أرسل الحجز',
    'Your place is held while we check the payment. You get the Google Meet link by email once it is approved.': 'نحجز مكانك أثناء مراجعة الدفعة. يصلك رابط Google Meet على البريد الإلكتروني بعد الموافقة.',
    'Please choose a time.': 'يرجى اختيار الموعد.',
    'We received your booking': 'استلمنا حجزك',
    'Your place is held. We check the payment, then email you the Google Meet link and a calendar invitation.': 'مكانك محجوز. نراجع الدفعة، ثم نرسل لك رابط Google Meet ودعوة التقويم على البريد الإلكتروني.',
    'Back to the home page': 'العودة إلى الصفحة الرئيسية',
    'This time is no longer available. Please choose another one.': 'هذا الموعد لم يعد متاحاً. يرجى اختيار موعد آخر.',
    'This meeting is now full. Please choose another time.': 'اكتمل عدد هذا الموعد. يرجى اختيار موعد آخر.',
    'You already booked this meeting with this email address.': 'لقد حجزت هذا الموعد من قبل بهذا البريد الإلكتروني.',
    'You already have two bookings waiting for confirmation. We will contact you soon.': 'لديك حجزان في انتظار التأكيد. سنتواصل معك قريباً.',

    /* Preview mode only */
    'Preview mode.': 'وضع المعاينة.',
    'Data is demo data stored only in this browser.': 'البيانات تجريبية ومحفوظة في هذا المتصفح فقط.',
    'Reset demo data': 'إعادة ضبط البيانات التجريبية',
    'Reset all preview data in this browser?': 'إعادة ضبط كل بيانات المعاينة في هذا المتصفح؟'
  };

  var WEEKDAYS = { Sunday: 'الأحد', Monday: 'الاثنين', Tuesday: 'الثلاثاء', Wednesday: 'الأربعاء', Thursday: 'الخميس', Friday: 'الجمعة', Saturday: 'السبت' };
  var MONTHS = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };
  function nServices(n) { n = +n; return n === 1 ? 'خدمة واحدة' : n === 2 ? 'خدمتان' : n + ' خدمات'; }
  function nDocs(n) { n = +n; return n === 1 ? 'مستند مطلوب واحد ناقص:' : n === 2 ? 'مستندان مطلوبان ناقصان:' : n + ' مستندات مطلوبة ناقصة:'; }
  function list(s) { return s.split(', ').map(T).join('، '); }

  var PATTERNS = [
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, function (m) { return MONTHS[m[1]] + ' ' + m[2]; }],
    [/^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday) (\d+) (\w+)$/, function (m) { return MONTHS[m[3]] ? WEEKDAYS[m[1]] + ' ' + m[2] + ' ' + MONTHS[m[3]] : null; }],
    [/^(\d\d:\d\d) in Egypt · (\d\d:\d\d) in Italy$/, function (m) { return m[1] + ' في مصر · ' + m[2] + ' في إيطاليا'; }],
    [/^(\d+) places left$/, function (m) { return m[1] === '2' ? 'باقي مكانان' : 'باقي ' + m[1] + ' أماكن'; }],
    [/^Maximum (\d+) people$/, function (m) { return 'بحد أقصى ' + m[1] + ' أشخاص'; }],
    [/^per service, or the Complete Package$/, function () { return "للخدمة الواحدة، أو الباقة الكاملة"; }],
    [/^EGP prices are fixed: (.+)\. No exchange-rate surprises\.$/, function (m) { return 'الأسعار بالجنيه ثابتة: ' + m[1].replace(/, /g, '، ') + '. بلا مفاجآت في سعر الصرف.'; }],
    [/^You save (.+) \((.+)\) compared to booking separately$/, function (m) { return 'توفّر ' + m[1] + ' (' + m[2] + ') مقارنةً بحجز كل خدمة على حدة'; }],
    [/^(\d+) services? · (.+)$/, function (m) { return nServices(m[1]) + ' · ' + m[2]; }],
    [/^Complete Package price applied: you save (.+)\.$/, function (m) { return 'تم تطبيق سعر الباقة الكاملة: توفّر ' + m[1] + '.'; }],
    [/^Add the last service to get the Complete Package for (.+)\.$/, function (m) { return 'أضف الخدمة الأخيرة لتحصل على الباقة الكاملة مقابل ' + m[1] + '.'; }],
    [/^Welcome back, (.*)\. You can add documents and payment screenshots here\.$/, function (m) { return 'أهلاً بعودتك ' + m[1] + '. يمكنك إضافة المستندات وصور الدفع من هنا.'; }],
    [/^✓ Complete Package applied: (.+) \((.+)\) instead of (.+)\. You save (.+)\.$/, function (m) { return '✓ تم تطبيق الباقة الكاملة: ' + m[1] + ' (' + m[2] + ') بدلاً من ' + m[3] + '. توفّر ' + m[4] + '.'; }],
    [/^Choose the Complete Package \((.+), save (.+)\)$/, function (m) { return 'اختر الباقة الكاملة (' + m[1] + '، وفّر ' + m[2] + ')'; }],
    [/^(\d+) of (\d+) ID sides uploaded$/, function (m) { return 'تم رفع ' + m[1] + ' من ' + m[2] + ' من وجهي البطاقة'; }],
    [/^(\d+) of (\d+) required documents uploaded$/, function (m) { return 'تم رفع ' + m[1] + ' من ' + m[2] + ' من المستندات المطلوبة'; }],
    [/^PDF, JPG or PNG, up to (.+) each\. Files go straight to your private Via Italia file\.$/, function (m) { return 'ملفات PDF أو JPG أو PNG، بحد أقصى ' + m[1] + ' للملف. تُحفظ الملفات مباشرة في ملفك الخاص لدى Via Italia.'; }],
    [/^Uploading (\d+)%$/, function (m) { return 'جارٍ الرفع ' + m[1] + '%'; }],
    [/^(.+) uploaded\.$/, function (m) { return 'تم رفع: ' + T(m[1]) + '.'; }],
    [/^(.+) · pay now and upload the screenshot\.$/, function (m) { return m[1] + ' · ادفع الآن وارفع صورة التحويل.'; }],
    [/^(.+) · we send you the euro payment details\.$/, function (m) { return m[1] + ' · نرسل لك تفاصيل الدفع باليورو.'; }],
    [/^(.*) · total (.+), confirmed paid (.+)$/, function (m) { return T(m[1]) + ' · الإجمالي ' + m[2] + '، المدفوع المؤكد ' + m[3]; }],
    [/^· (.+)$/, function (m) { var t = tr(m[1]); return t == null ? null : '· ' + t; }],
    [/^Euros \((.+)\) – Via Italia will contact me$/, function (m) { return 'باليورو (' + m[1] + ') – ستتواصل معي Via Italia'; }],
    [/^(\d+) required documents? (?:is|are) missing:$/, function (m) { return nDocs(m[1]); }],
    [/^(.*)\. You can still submit now and upload them later from your account\.$/, function (m) { return list(m[1]) + '. يمكنك الإرسال الآن ورفعها لاحقاً من حسابك.'; }],
    [/^Thank you, (.*)\. Your reference is$/, function (m) { return 'شكراً ' + m[1] + '. رقمك المرجعي هو'; }],
    [/^This file is (.+)\. Files must be (.+) or smaller\.$/, function (m) { return 'حجم هذا الملف ' + m[1] + '. يجب ألا يزيد حجم الملف عن ' + m[2] + '.'; }],
    [/^This file does not look like a real (\w+)\. Please export it again\.$/, function (m) { return 'لا يبدو هذا الملف بصيغة ' + m[1] + ' سليمة. يرجى حفظه مرة أخرى.'; }],
    [/^Please fill in: (.+)\.$/, function (m) { return 'يرجى إدخال: ' + T(m[1]) + '.'; }]
  ];

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function has(k) { return Object.prototype.hasOwnProperty.call(AR, k); }
  // Returns the Arabic for an English text, or null when there is none.
  function tr(s) {
    var k = norm(s);
    if (!k || !/[A-Za-z]/.test(k)) return null;
    if (has(k)) return AR[k];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = k.match(PATTERNS[i][0]);
      if (m) { var out = PATTERNS[i][1](m); if (out != null) return out; }
    }
    // Lists of known names: "University Admission + Visa…" or "CV, Passport (photo page)".
    var seps = [[' + ', ' + '], [', ', '، ']];
    for (var j = 0; j < seps.length; j++) {
      if (k.indexOf(seps[j][0]) > 0) {
        var parts = k.split(seps[j][0]);
        if (parts.every(has)) return parts.map(function (p) { return AR[p]; }).join(seps[j][1]);
      }
    }
    return null;
  }
  function T(s) { var t = tr(s); return t == null ? s : t; }
  // Keeps prices like "€500 = EGP 32,000" in the right order inside Arabic sentences.
  function isolate(s) {
    return s.replace(/(?:€|EGP )\d(?:[\d,.]*\d)?(?: = (?:€|EGP )\d(?:[\d,.]*\d)?)?|\d(?:[\d.]*\d)? (?:MB|KB)\b/g, function (m) { return '\u2066' + m.replace(/ /g, '\u00a0') + '\u2069'; });
  }

  /* ── Applying translations to the page ── */
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, NOSCRIPT: 1 };
  var ATTRS = ['placeholder', 'aria-label', 'title'];
  var texts = new Map();   // text node -> [english, arabic]
  var attrs = [];          // [element, attribute, english, arabic]
  var active = false, observer = null;

  function skipped(el) {
    for (; el && el !== root; el = el.parentElement) {
      if (SKIP[el.tagName] || el.getAttribute('translate') === 'no' || el.classList.contains('policy-text') ||
          el.classList.contains('ref') || el.classList.contains('fname')) return true;
    }
    return false;
  }
  function doText(node) {
    var v = node.nodeValue;
    var known = texts.get(node);
    if (known && v === known[1]) return;
    if (!node.parentElement || skipped(node.parentElement)) return;
    var t = tr(v);
    if (t == null) return;
    var p = node.parentElement;
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.textContent);
    var out = v.match(/^\s*/)[0] + isolate(t) + v.match(/\s*$/)[0];
    texts.set(node, [v, out]);
    node.nodeValue = out;
  }
  function doAttrs(el) {
    if (skipped(el) && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') return;
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a);
      if (!v) return;
      var t = tr(v);
      if (t == null) return;
      attrs.push([el, a, v, t]);
      el.setAttribute(a, t);
    });
  }
  /* ── Payment & Refund Policy in Arabic ──
   * policy-ar.txt is the Arabic translation of the English policy saved in Admin → Settings.
   * POLICY_EN is a fingerprint of the English text that was translated. If the English policy
   * is changed later, the fingerprint no longer matches and the pop-up shows the English text
   * (with a note) until policy-ar.txt is updated and POLICY_EN is set to the new fingerprint
   * (VII18n.fingerprint(document.querySelector('.policy-text').textContent) in the console). */
  var POLICY_EN = '1377e333';
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '');
  var policyAr = null;
  function loadPolicyAr() {
    if (!policyAr) {
      policyAr = fetch(BASE + 'policy-ar.txt', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('missing');
        return r.text();
      }).catch(function () { policyAr = null; return null; });
    }
    return policyAr;
  }
  function fingerprint(text) {
    var s = String(text).replace(/\s/g, ''), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function note(text) {
    var n = document.createElement('div');
    n.className = 'callout info policy-lang-note';
    n.setAttribute('translate', 'no');
    n.textContent = text;
    return n;
  }
  function policyNote(el) {
    if (!el.classList || !el.classList.contains('policy-text') || el.classList.contains('policy-text-ar') || el.hasAttribute('data-ar')) return;
    el.setAttribute('data-ar', 'pending');
    if (fingerprint(el.textContent) !== POLICY_EN) {
      el.parentNode.insertBefore(note('النص الرسمي لهذه السياسة باللغة الإنجليزية. للاستفسار عن أي بند، تواصل مع Via Italia.'), el);
      return;
    }
    loadPolicyAr().then(function (ar) {
      if (!active || !el.isConnected) return;
      if (!ar) { el.parentNode.insertBefore(note('النص الرسمي لهذه السياسة باللغة الإنجليزية. للاستفسار عن أي بند، تواصل مع Via Italia.'), el); return; }
      var box = document.createElement('div');
      box.className = 'policy-text policy-text-ar';
      box.setAttribute('translate', 'no');
      box.textContent = isolate(ar.trim());
      var n = note('هذه ترجمة عربية لسياسة الدفع والاسترداد. النص الإنجليزي هو النص الرسمي، ويُعتمد عند وجود أي اختلاف. ');
      var sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'link-btn';
      sw.textContent = 'عرض النص الإنجليزي';
      sw.onclick = function () {
        var showEn = el.hidden;
        el.hidden = !showEn; box.hidden = showEn;
        sw.textContent = showEn ? 'عرض الترجمة العربية' : 'عرض النص الإنجليزي';
      };
      n.appendChild(sw);
      el.hidden = true;
      el.setAttribute('data-ar', 'shown');
      el.parentNode.insertBefore(n, el);
      el.parentNode.insertBefore(box, el);
    });
  }
  function walk(node) {
    if (node.nodeType === 3) return doText(node);
    if (node.nodeType !== 1) return;
    doAttrs(node);
    policyNote(node);
    if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
    var tw = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else { doAttrs(n); policyNote(n); }
    }
  }
  function onMutations(list) {
    list.forEach(function (m) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    });
  }

  function setDir(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
  function start() {
    active = true;
    setDir('ar');
    loadPolicyAr();
    walk(root);
    if (!observer) observer = new MutationObserver(onMutations);
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function stop() {
    active = false;
    if (observer) observer.disconnect();
    texts.forEach(function (pair, node) { if (node.nodeValue === pair[1]) node.nodeValue = pair[0]; });
    texts.clear();
    attrs.forEach(function (a) { if (a[0].getAttribute(a[1]) === a[3]) a[0].setAttribute(a[1], a[2]); });
    attrs = [];
    document.querySelectorAll('.policy-lang-note').forEach(function (n) { n.remove(); });
    document.querySelectorAll('.policy-text-ar').forEach(function (n) { n.remove(); });
    document.querySelectorAll('.policy-text[data-ar]').forEach(function (n) { n.hidden = false; n.removeAttribute('data-ar'); });
    setDir('en');
  }

  /* ── Language button ── */
  var btn = null;
  function paintButton() {
    if (!btn) return;
    btn.textContent = active ? 'English' : 'العربية';
    btn.lang = active ? 'en' : 'ar';
    btn.setAttribute('aria-label', active ? 'Switch to English' : 'التبديل إلى العربية');
    if (window.VITheme) window.VITheme.repaint();
  }
  function setLang(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) { /* private mode */ }
    if (lang === 'ar' && !active) start(); else if (lang !== 'ar' && active) stop();
    paintButton();
  }

  // Native confirm() boxes ("Remove this file?") follow the language too.
  var nativeConfirm = window.confirm;
  window.confirm = function (msg) { return nativeConfirm.call(window, active ? T(String(msg)) : msg); };

  var pref = null;
  try { pref = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  var wantAr = pref ? pref === 'ar' : /^ar\b/i.test(navigator.language || '');
  if (wantAr) {
    root.classList.add('i18n-wait');
    start();
    setTimeout(function () { root.classList.remove('i18n-wait'); }, 1500);
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (active) walk(document.body);
    root.classList.remove('i18n-wait');
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pref-btn lang';
    btn.onclick = function () { setLang(active ? 'en' : 'ar'); };
    var box = window.VITheme ? window.VITheme.prefsBox() : document.body;
    box.insertBefore(btn, box.firstChild);
    paintButton();
  });

  window.VII18n = { setLang: setLang, t: T, fingerprint: fingerprint, active: function () { return active; } };
})();
