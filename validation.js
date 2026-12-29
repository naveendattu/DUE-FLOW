export function rules(password) {
  return [
    ["At least 10 characters", Array.from(password).length >= 10],
    ["One uppercase letter", /\p{Lu}/u.test(password)],
    ["One number", /[0-9]/.test(password)],
    ["One special character", /[\p{P}\p{S}]/u.test(password)],
  ];
}
export function validate(b) {
  if (
    ![
      b.fullName,
      b.name,
      b.email,
      b.phone,
      b.password,
      b.confirm,
      b.answer,
      b.nonce,
    ].every((v) => typeof v === "string" && v.trim())
  )
    return "Complete all fields, including the CAPTCHA.";
  if ([b.fullName, b.name].some((v) => v.length > 120))
    return "Use no more than 120 characters for each name.";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()) ||
    b.email.length > 254
  )
    return "Enter a valid email address.";
  if (
    !/^\+?[0-9]{7,15}$/.test(b.phone.replace(/[ ().-]/g, "")) ||
    b.phone.length > 30
  )
    return "Enter a phone number with 7 to 15 digits.";
  if (b.password.length > 128 || rules(b.password).some(([, ok]) => !ok))
    return "Your password must meet all four requirements and fit within 128 characters.";
  if (b.password !== b.confirm) return "The passwords do not match.";
}
