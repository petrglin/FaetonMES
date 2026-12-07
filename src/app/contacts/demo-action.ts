"use server";

import { getQuoteMailConfig, sendSiteMail } from "@/lib/quote-mail";
import { inquiryRecipients, isEmail } from "@/lib/quote-request";

export async function requestDemo(form: FormData) {
  const name = form.get("name");
  const company = form.get("company");
  const phone = form.get("phone");
  const email = form.get("email");

  if (typeof name !== "string" || !name.trim() || name.length > 100 || /[\r\n\0]/.test(name)) {
    return { ok: false, message: "Укажите ваше имя." };
  }
  if (typeof company !== "string" || !company.trim() || company.length > 150 || /[\r\n\0]/.test(company)) {
    return { ok: false, message: "Укажите название компании." };
  }
  if (typeof phone !== "string" || phone.length > 30 || !/^[+\d(). -]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))) {
    return { ok: false, message: "Проверьте номер телефона." };
  }
  if (typeof email !== "string" || !isEmail(email.trim())) {
    return { ok: false, message: "Укажите корректный email для ответа." };
  }

  const subject = "FaetonMES — запрос демо";
  const text = [
    "Запрос демо с сайта FaetonMES",
    "",
    `Имя: ${name.trim()}`,
    `Компания: ${company.trim()}`,
    `Телефон: ${phone.trim()}`,
    `Email: ${email.trim()}`,
  ].join("\r\n");
  const emailLink = `mailto:${inquiryRecipients.join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const config = getQuoteMailConfig();
  if (!config) return { ok: false, message: "Отправка с сайта пока недоступна.", emailLink };

  try {
    await sendSiteMail(config, {
      to: [...inquiryRecipients],
      subject,
      text,
      replyTo: { name: name.trim(), address: email.trim() },
    });
    return { ok: true, message: "Заявка отправлена. Мы свяжемся с вами по указанным контактам." };
  } catch {
    return { ok: false, message: "Не удалось отправить заявку. Попробуйте ещё раз или отправьте письмо.", emailLink };
  }
}
