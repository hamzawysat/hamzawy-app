import React, { useContext } from 'react';
import { Text as NativeText } from 'react-native';
import { AppPreferencesContext } from '../context/AppPreferencesContext';

const translations = {
  'الرئيسية':'Home','حسابي':'Account','الطلبات':'Orders','الطلبات المتاحة':'Available jobs','المتاحة':'Available','المحفظة':'Wallet','المتجر':'Store','اشتراكاتي':'My subscriptions',
  'تسجيل الخروج':'Log out','تغيير كلمة المرور':'Change password','تعديل بياناتي':'Edit my profile','إعدادات التطبيق':'App settings','إرسال':'Send','إلغاء':'Cancel','تأكيد':'Confirm','رجوع':'Back','حفظ':'Save','تحديث':'Refresh','بحث':'Search','اختيار':'Select','إغلاق':'Close','تحميل':'Loading','جاري التحميل...':'Loading...','جاري التحديث...':'Refreshing...','حاول مرة أخرى.':'Please try again.',
  'لا توجد طلبات':'No jobs found','لا توجد طلبات متاحة حاليًا.':'No jobs are available right now.','لا توجد محادثات':'No conversations','لا توجد رسائل':'No messages','لا توجد إشعارات':'No notifications','لا توجد بيانات':'No data available','غير محددة':'Not specified','غير متاح':'Unavailable','غير معروف':'Unknown','—':'—',
  'تفاصيل الطلب':'Job details','تفاصيل الشغلانة':'Job details','رقم الطلب':'Order number','رقم الشغلانة':'Job number','العميل':'Customer','الفني':'Technician','الهاتف':'Phone','العنوان':'Address','المنطقة':'Area','الخدمة':'Service','التخصص':'Specialty','الوصف':'Description','وصف الطلب':'Job description','الميزانية':'Budget','السعر':'Price','التكلفة':'Cost','الموعد':'Schedule','تاريخ الطلب':'Request date','الحالة':'Status','التقييم':'Rating','العروض':'Offers','عرض السعر':'Price offer','السعر المقترح':'Proposed price','مدة التنفيذ':'Completion time','ملاحظات':'Notes',
  'تقديم عرض':'Submit offer','إرسال العرض':'Send offer','قبول العرض':'Accept offer','رفض العرض':'Reject offer','إلغاء الطلب':'Cancel order','تأكيد الإنهاء':'Confirm completion','إنهاء الخدمة':'Complete service','تم قبول العرض':'Offer accepted','تم رفض العرض':'Offer rejected','بانتظار تأكيد العميل على الإنهاء':'Waiting for customer completion confirmation','في انتظار تأكيد العميل':'Waiting for customer confirmation','مكتمل':'Completed','مكتملة':'Completed','قيد التنفيذ':'In progress','قيد الانتظار':'Pending','ملغي':'Cancelled','مرفوض':'Rejected','مقبول':'Accepted','جديد':'New',
  'المحادثة':'Chat','المحادثات':'Chats','اكتب رسالتك':'Write your message','اكتب رسالة':'Write a message','إرسال رسالة':'Send message','إرسال صورة':'Send image','إرفاق صورة':'Attach image','إرفاق ملف':'Attach file','الرد':'Reply','عرض المحادثة':'View chat','فتح المحادثة':'Open chat','آخر رسالة':'Last message','تم إرسال الرسالة':'Message sent','تعذر إرسال الرسالة':'Could not send message',
  'تأكيد استلام الخدمة':'Confirm service receipt','تأكيد الاستلام':'Confirm receipt','في انتظار تأكيد العميل لإغلاق الخدمة.':'Waiting for the customer to confirm before closing the service.','تم إرسال طلب إنهاء الخدمة':'Completion request sent','تعذر تحميل الزيارات':'Could not load visits','تحديث الزيارات':'Refresh visits','زيارات الصيانة المسندة إليّ':'Maintenance visits assigned to me','وصف العمل المنفذ':'Work performed description',
  'الرصيد الحالي':'Current balance','رصيد المحفظة':'Wallet balance','شحن المحفظة':'Add funds','سجل الحركات':'Transaction history','طلب شحن':'Top-up request','إرسال طلب الشحن':'Submit top-up request','قيمة الشحن':'Top-up amount','طريقة الدفع':'Payment method','الدفع عند الاستلام':'Cash on delivery','الدفع بالمحفظة':'Pay with wallet',
  'الأسئلة الشائعة':'Frequently asked questions','الدعم الفني':'Support','تواصل معنا':'Contact us','الإعدادات':'Settings','اللغة':'Language','المظهر':'Appearance','الوضع الداكن':'Dark mode','العربية':'Arabic','الإنجليزية':'English',
  'ادعُ صديقك واكسب 50 جنيهًا':'Invite a friend and earn EGP 50','ادعُ فنيًا واكسب 150 جنيهًا':'Invite a technician and earn EGP 150','عرض تفاصيل الدعوة':'Show referral details','إخفاء تفاصيل الدعوة':'Hide referral details','تحديث بيانات الدعوة':'Refresh referral details'
};
const ordered = Object.entries(translations).sort((a,b)=>b[0].length-a[0].length);
function localize(value, language) {
  if (language !== 'en' || typeof value !== 'string') return value;
  let output = value;
  for (const [ar,en] of ordered) output = output.split(ar).join(en);
  return output;
}
function mapChildren(children, language) {
  if (typeof children === 'string') return localize(children, language);
  if (Array.isArray(children)) return children.map(child => mapChildren(child, language));
  if (React.isValidElement(children) && children.props?.children != null) {
    return React.cloneElement(children, undefined, mapChildren(children.props.children, language));
  }
  return children;
}
export default function AppText({ children, ...props }) {
  const { language = 'ar' } = useContext(AppPreferencesContext);
  return <NativeText {...props}>{mapChildren(children, language)}</NativeText>;
}
