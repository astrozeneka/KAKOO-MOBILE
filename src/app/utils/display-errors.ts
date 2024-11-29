import { FormGroup } from "@angular/forms"

export const displayErrors = (
  form:FormGroup, 
  displayedError:{[key:string]:string|undefined},
  translate:(v:string)=>string
) => {
    // The form level validation
    if (form.errors?.['atLeastOneRequired']){
      displayedError['.'] = translate("At least one field is required")
    } else if (form.errors?.['startEndDate']){
      displayedError['.'] = translate("Start date must be before end date")
    } else {
      displayedError['.'] = undefined
    }

    // For all items in the form
    for (let key in form.controls){
      // If the item is invalid
      if (form.controls[key].invalid){
        if (form.controls[key].errors?.['required']){
          displayedError[key] = translate("Required field")
        } else if (form.controls[key].errors?.['email']){
          displayedError[key] = translate("Invalid email")
        } else if (form.controls[key].errors?.['phone']) {
          displayedError[key] = translate("Invalid phone number")
        } else if (form.controls[key].errors?.['minlength']) {
          displayedError[key] = translate("Too short")
        } else if (form.controls[key].errors?.['maxlength']) {
          displayedError[key] = translate("Too long")
        } else if (form.controls[key].errors?.['url']) {
          displayedError[key] = translate("Invalid URL")
        } else if (form.controls[key].errors?.['year']) {
          displayedError[key] = translate("Invalid year")
        } else if (form.controls[key].errors?.['email_exists']) {
          displayedError[key] = translate("Email already exists")
        } else if (form.controls[key].errors?.['phone_exists']) {
          displayedError[key] = translate("Phone number already exists")
        } else if (form.controls[key].errors?.['atLeastOneRequired']) {
          displayedError[key] = translate("At least one field is required")
        } else if (form.controls[key].errors?.['yearOfExperience']) {
          displayedError[key] = translate("Invalid year of experience")
        } else if (form.controls[key].errors?.['dailyRate']) {
          displayedError[key] = translate("Invalid daily rate")
        } else if (form.controls[key].errors?.['pastDate']) {
          displayedError[key] = translate("Date must be in the past")
        } else if (form.controls[key].errors?.['expirationDate']) {
          displayedError[key] = translate("Expiration date should be in the future")
        } else if (form.controls[key].errors?.['startEndDate']) {
          displayedError[key] = translate("Start date must be before end date")
        } else {
          console.warn("Unhandled validation error message " + key)
        }
      } else {
        displayedError[key] = undefined
      }
    }
  }