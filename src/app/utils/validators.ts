
import { AbstractControl } from "@angular/forms"

export const UrlValidator = (control: AbstractControl) => {
    const value = control.value as string
    if (!value) return null
    const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/
    if (!urlPattern.test(value)) return { url: true }
    return null
}

export const YearValidator = (control: AbstractControl) => {
    const value = control.value as string
    if (!value) return null
    const yearPattern = /^\d{4}$/
    if (!yearPattern.test(value)) return { year: true }
    return null
}

export const EmailValidator = (control: AbstractControl) => {
    const value = control.value as string
    if (!value) return null
    const mailPattern = /^[a-zA-Z0-9._%+-]+(\+[a-zA-Z0-9._%+-]+)?@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
    if (!mailPattern.test(value)) return { email: true }
    return null
}

export const AtLeastOneFieldRequiredValidator = (form: AbstractControl) => {
    return Object.values((form as any).controls).some(control => (control as any).value) 
      ? null 
      : { atLeastOneRequired: true };
}

export const YearOfExperienceValidator = (control: AbstractControl) => {
    // Should be an integer between 0 and 100
    console.log(control.value)
    console.log(parseInt(control.value))
    if (parseInt(control.value) != control.value) return { yearOfExperience: true }
    const value = control.value as number
    if (!value) return null
    if (value < 0 || value > 100) return { yearOfExperience: true }
    return null
}