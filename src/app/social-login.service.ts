import { Injectable } from '@angular/core';
import { ContentService } from './services/content.service';
import { environment } from 'src/environments/environment';
import { catchError, tap, throwError } from 'rxjs';
import { Browser } from '@capacitor/browser';
import { GoogleAuthorize } from './models/GoogleAuthorize';
import { FeedbackService } from './services/feedback.service';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class SocialLoginService {

  constructor(
    private cs: ContentService,
    public translate: TranslateService,
    private fs: FeedbackService
  ) { }

  loginWithGoogle(deviceToken: string) {
    return this.cs.get_exp_fullurl(`${environment.apiEndpoint}/oauth2/authorize/google/v2?deviceToken=${deviceToken}`, {})
      .pipe(
        catchError((error)=>{
          console.log(`Error while sending the device token - ${JSON.stringify(error)}`)
          return throwError(()=>error)
        }),
        tap((res:GoogleAuthorize)=>{
          console.log(`Retrieve the url from backend: ${JSON.stringify(res)}`)
          // Open the browser using browser plugin
          Browser.open({url: res.url})
          Browser.addListener('browserPageLoaded', ()=>{
            console.log(event)
          })
        })
      )
  }

  handleAbortedAttempt() {
    return catchError((err)=>{
      console.log(`Exception occurs when the user is trying to exchange token, the login process is probably aborted`)
      console.log(JSON.stringify(err))
      this.fs.registerNow({
        message: this.translate.instant("Login process has been aborted"),
        color: "danger",
        type: "toast",
        position: "bottom"
      })
      return throwError(()=>err)
    })
  }
}
