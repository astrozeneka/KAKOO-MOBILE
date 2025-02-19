import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonContent, IonHeader, IonBackButton, IonTitle, IonToolbar, IonItem, IonLabel, IonInput, IonButton, IonIcon, ToastController } from '@ionic/angular/standalone';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { AbstractPage } from 'src/app/abstract-page';
import { UXForm } from 'src/app/utils/ux-form';
import { ContentService } from 'src/app/services/content.service';
import { BackButtonComponent } from "../../back-button/back-button.component";
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { I18nPipe, I18nPipeShortened } from 'src/app/i18n.pipe';
import { LanguageButtonComponent } from 'src/app/components/language-button/language-button.component';
import { DevDebugButtonComponent } from "../../dev-prod-components/debug-button/dev-debug-button/dev-debug-button.component";
import { environment } from 'src/environments/environment';
import { ProdDebugButtonComponent } from 'src/app/dev-prod-components/debug-button/prod-debug-button/prod-debug-button.component';
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { catchError, combineLatest, debounce, debounceTime, filter, finalize, map, Observable, of, Subject, switchMap, take, takeUntil, tap, throwError, timer } from 'rxjs';
// Icon icon alert-circle-outline from ionicons
import { alertCircleOutline } from 'ionicons/icons';
import { UxButtonComponent } from 'src/app/submodules/angular-ux-button/standalone/ux-button.component';
import { displayErrors } from 'src/app/utils/display-errors';
import { User, Role } from 'src/app/models/User';
import { TopbarComponent } from 'src/app/components/topbar/topbar.component';
import { OutlineInputComponent } from "../../components/outline-input/outline-input.component";
import { FastSigninComponent as DevFastSigninComponent } from 'src/app/submodules/fast-signin/standalone/fast-signin.component';
import { ProdFastSigninComponent } from 'src/app/submodules/fast-signin/standalone/prod-fast-signin.component';
import { Feedback, FeedbackService } from 'src/app/services/feedback.service';
import { Candidate } from 'src/app/models/Candidate';
import { ProfileDataService } from 'src/app/services/profile-data.service';
import { ProfileUtilsService } from 'src/app/services/profile-utils.service';
import { GoogleAuthorize } from 'src/app/models/GoogleAuthorize';
import { Browser } from '@capacitor/browser';
import { NotificationService } from 'src/app/notification.service';
import { App } from '@capacitor/app';
import { SocialLoginService } from 'src/app/social-login.service';

export function fireSecondOrFirstAfterDelay<T>(delay: number) {
  return (source: Observable<T>) =>
    new Observable<T>((observer) => {
      let firstData: T | null = null;
      let secondDataReceived = false;

      return source
        .pipe(
          tap((data) => {
            if (firstData === null) {
              firstData = data;
              secondDataReceived = false;
            } else {
              secondDataReceived = true;
              observer.next(data);
              firstData = null; // Reset after second data is emitted
            }
          }),
          switchMap(() =>
            /*secondDataReceived
              ? of(null) // Skip timer if second data already fired
              : timer(delay).pipe(
                  takeUntil(source),
                  tap(() => {
                    if (!secondDataReceived && firstData !== null) {
                      observer.next(firstData);
                      firstData = null;
                    }
                  })
                )*/
            secondDataReceived
              ? of(null)
              : timer(delay).pipe(
                tap((d)=>{
                  console.log("Delay !!!")
                  if (!secondDataReceived && firstData !== null){
                    observer.next(firstData);
                    firstData = null;
                  }
                }))
          )
        )
        .subscribe();
    });
}

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: [
    './login.page.scss',
    '../../stylesheets/login-signup.scss'
  ],
  standalone: true,
  imports: [
    IonIcon, IonButton, IonBackButton, IonInput, IonLabel, IonItem, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, ReactiveFormsModule, BackButtonComponent,
    TranslateModule, I18nPipe, I18nPipeShortened, LanguageButtonComponent, UxButtonComponent, TopbarComponent,
    ...[(environment.production ? ProdDebugButtonComponent : DevDebugButtonComponent)],
    ...[(environment.production ? ProdFastSigninComponent : DevFastSigninComponent)],
    OutlineInputComponent, RouterModule
]
})
export class LoginPage extends AbstractPage implements OnInit {

  form: UXForm = new UXForm({ // This is a good tool to develop in a new projects (should put it in a new experimental branch)
    "email": new FormControl('', [Validators.required, Validators.email]),
    "password": new FormControl('', [Validators.required])
  });
  displayedError: {[key:string]:string|undefined} = {
    "email": undefined,
    "password": undefined
  }

  // 3. Loading UX
  formIsLoading: boolean = false
  
  // 4. To display if the credential failed or not
  credentialFailed: boolean = false

  // 5. The error
  error: string = null as any

  // 6. The language
  lang: "en"|"fr" = "en"

  // 7. The feedback
  formErrorFeedbackMessage: string|null = null

  // 8. Check if the user is amidst a login process
  loggingIn: boolean = false

  // Device token (same as in signup.page.ts)
  deviceToken: string|null = null

  // 9. Social login
  appStateChangeListener: any;
  appResumed$: Subject<void> = new Subject<void>()
  googleIsLoading: boolean = false
  public loggingInFromGoogle:boolean = false

  constructor(
    private router:Router,
    private cs: ContentService,
    public translate: TranslateService,
    private httpClient: HttpClient,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private fs: FeedbackService,
    private pds: ProfileDataService,
    public pus: ProfileUtilsService,
    private ns: NotificationService,
    private toastController: ToastController,
    private sls: SocialLoginService
  ) {
    super(
      router
    );
    this.lang = (this.translate.currentLang.includes("fr") ? "fr" : "en") as "en"|"fr"
  }

  ngOnInit() {
    // Check active language
    

    // 1.0 - Handle passwordless login
    
    // Feature for a better feedback management (I think it is ok)
    this.form.statusChanges.subscribe((status)=>{
      if (this.form.invalid) {
        displayErrors(this.form, this.displayedError, (v)=>this.translate.instant(v))
        this.cdr.detectChanges()
      }
    })

    // Handle the get 'error' parameter
    // .pipe(filter((e:NavigationEnd)=>this.router.url.includes('/login')))

    this.router.events
      .pipe(filter((e)=>e instanceof NavigationEnd))
      .subscribe((e)=>{
        // Normally, 'pipe' can be used but it is not working (idk why ?)
        if (this.router.url.includes('/login')) {
          this.error = this.route.snapshot.queryParamMap.get('error') as any
          if (this.error == 'session-expired'){
            this.fs.registerNow({
              message: this.translate.instant("Your session has expired. Please login again"),
              type: 'login-feedback' as any
            })
          }
        }
      })
    
    // Handle the feedback
    this.fs.displayFeedback$
      .pipe(filter(e => e?.type == "login-feedback" as any))
      .subscribe((f:Feedback)=>{
        this.formErrorFeedbackMessage = f.message
        this.cdr.detectChanges()
      })

    /*// Handle login success
    this.cs.userData$.subscribe((user:User|null)=>{
      console.log(user)
    })
    this.cs.candidateData$.subscribe((candidate:Candidate|null)=>{
      // In case of candidate is null, it is hasn't candidateId yet
      console.log(candidate)
    })*/

    let round = 0
    combineLatest([this.cs.userData$, this.cs.candidateData$])
      .pipe(fireSecondOrFirstAfterDelay(600))
      .subscribe(([user, candidate])=>{
        if (candidate != null && (this.loggingIn || this.loggingInFromGoogle) && this.router.url.includes('/login')){
          this.loggingIn = false
          let nextPage = this.pus.getAppPageUrlAfterLogin(candidate)
          this.router.navigate(nextPage)
          this.loggingInFromGoogle = false
        }
      })
    /*combineLatest([this.cs.userData$, this.cs.candidateData$])
      .subscribe(([user, candidate])=>{
        // Case 1. Candidate is {}
        if (candidate?.resumeAttachmentEntity){
          console.log("Should upload CV")
        } else {
          
        }
      })*/

    // Listen for changes in app state

    this.appStateChangeListener = App.addListener('appStateChange', async (e:any)=>{
      const state = e.detail || e
      if (state.isActive === true){
        this.appResumed$.next()
      }
    })

    // Device token (for testing) // !! DELETE THE CODE BELOW LATER
    this.ns.deviceToken$.subscribe((token)=>{
      this.deviceToken = token
      this.cdr.detectChanges()
    })
  }

  async requestLogin() {
    // mark form as touched
    this.form.markAllAsTouched()
    if (this.form.invalid){
      displayErrors(this.form, this.displayedError, (v)=>this.translate.instant(v))
      this.cdr.detectChanges()
      return;
    }

    this.formIsLoading = true
    this.loggingIn = true
    // Test JWT exchange
    this.cs.requestLogin({
      username: this.form.value.email,
      password: this.form.value.password
    })
      .pipe(catchError((error:HttpErrorResponse)=>{
        // Todo, manage Feedback (use the feedback service)
        if (error.status == 0){
          this.fs.registerNow({
            message: this.translate.instant("Connection failed. Please check your internet connection"),
            type: 'login-feedback' as any
          })
        } else if (error.status == 401 || error.status == 400){
          this.fs.registerNow({
            message: this.translate.instant("Invalid credentials"),
            //type: 'login-feedback' as any
            color: "danger",
            type: "toast",
            position: "bottom"
          })
        }
        this.credentialFailed = true
        return throwError(error)
      }), finalize(()=>{this.formIsLoading = false}))
      .subscribe((response)=>{
        console.log(`Response ${JSON.stringify(response)}`)
        this.credentialFailed = false
        // Here, redirect the user to the next page

        // First, load the use data using api
        this.cs.requestUserDataRefresh().then(()=>{
          setTimeout(()=>{
            this.cs.requestCandidateDataRefresh()
          }, 0) // Before it was 200
        })
        this.form.reset()
        /*this.cs.get_exp('/api/v1/self-candidate/get-user', {}) 
          .subscribe(async (response: User)=>{

            await this.cs.userData.set(response)

            // Another condition will be used, but not the candidateId
            // this.router.navigate(['/welcome'])
            console.log(response)
              
            // Fetch user data
            // Redirect to the next page

            // If not have cv yet


            //
            // Else, redirect to the dashboard
          })*/

      })    
  }

  async loginUsingProvider(provider: string) {
    // 3.0 - Handle login using provider
  }


  // Ionicons
  alertCircleOutline = alertCircleOutline;

  // 9. Social login (the code is the same as in signup, should be refactored)
  signupWithGoogle(){
    if (!this.deviceToken){
      return
    }
    this.googleIsLoading = true
    this.sls.loginWithGoogle(this.deviceToken)
      .pipe(
        switchMap((res:GoogleAuthorize)=>{
          return this.appResumed$.pipe(take(1))
        }),
        switchMap((res)=>{
          return this.cs.get_exp_fullurl(`${environment.apiEndpoint}/api/v1/fcm/get-jwt-token?deviceToken=${this.deviceToken}`, {})
        }),
        this.sls.handleAbortedAttempt(),
        finalize(()=>{
          this.googleIsLoading = false
          this.cdr.detectChanges()
        })
      ).subscribe(async (res:any)=>{
        console.log(`Ok, user is back after logged in`)
        console.log(`Here is the token ${JSON.stringify(res)}`)
        let token = res.message
        if (!token){
          // Seems not to work due to a bug
          this.fs.registerNow({
            message: this.translate.instant("An error occured while logging in"),
            color: 'danger',
            type: 'toast',
            position: 'bottom'
          })
        } else {
          this.loggingInFromGoogle = true
          await this.cs.token.set(`Bearer ${token}`)
          console.log("Token set")
          //await wait(1000)
          this.cs.requestCandidateDataRefresh().then(()=>{
            this.cs.get_exp('/api/v1/self-candidate/get-user', {})
            .pipe(catchError((error)=>{
              console.log(`Error while refreshing the data - ${JSON.stringify(error)}`)
              return throwError(()=>error)
            }))
            .subscribe(async (response: User)=>{
              console.log(`Response: ${JSON.stringify(response)}`)
            })
            console.log("Data refreshed")
          })
          
        }
      })

    /*
    this.cs.get_exp_fullurl(`${environment.apiEndpoint}/oauth2/authorize/google/v2?deviceToken=${this.deviceToken}`, {})
      .pipe(
        catchError((error)=>{
          console.log(`Error while sending the device token - ${JSON.stringify(error)}`)
          return throwError(()=>error)
        }),
        switchMap((res:GoogleAuthorize)=>{
          console.log(`Retrieve the url from backend: ${JSON.stringify(res)}`)
          // Open the browser using browser plugin
          Browser.open({url: res.url})
          Browser.addListener('browserPageLoaded', ()=>{
            console.log(event)
          })
          return this.appResumed$.pipe(take(1))
        }),
        switchMap((res)=>{
          return this.cs.get_exp_fullurl(`${environment.apiEndpoint}/api/v1/fcm/get-jwt-token?deviceToken=${this.deviceToken}`, {})
        }),
        catchError((err)=>{
          this.fs.registerNow({
            message: this.translate.instant("Login process has been aborted"),
            color: "danger",
            type: "toast",
            position: "bottom"
          })
          console.log(`Exception occurs when the user is trying to exchange token, the login process is probably aborted`)
          return throwError(()=>err)
        }),
        finalize(()=>{
          this.googleIsLoading = false
          this.cdr.detectChanges()
        })
      ).subscribe(async (res:{code:any,type:any,message:string})=>{
        console.log(`Ok, user is back after logged in`)
        console.log(`Here is the token ${JSON.stringify(res)}`)
        let token = res.message
        if (!token){
          // Seems not to work due to a bug
          this.fs.registerNow({
            message: this.translate.instant("An error occured while logging in"),
            color: 'danger',
            type: 'toast',
            position: 'bottom'
          })
        } else {
          this.loggingInFromGoogle = true
          await this.cs.token.set(`Bearer ${token}`)
          console.log("Token set")
          //await wait(1000)
          this.cs.requestCandidateDataRefresh().then(()=>{
            this.cs.get_exp('/api/v1/self-candidate/get-user', {})
            .pipe(catchError((error)=>{
              console.log(`Error while refreshing the data - ${JSON.stringify(error)}`)
              return throwError(()=>error)
            }))
            .subscribe(async (response: User)=>{
              console.log(`Response: ${JSON.stringify(response)}`)
            })
            console.log("Data refreshed")
          })
          
        }
        //console.log(JSON.stringify(res))
        // await this.token.set(response.headers.get('Authorization')!)
      })*/
      

    return
  }

  /**
   * To be deleted later
   */
  async testFeedbackService(){
    await this.fs.registerNow({
      message: "Test",
      color: "danger",
      type: "toast",
      position: "bottom"
    })
  }

  async testToast(){
    let toast = await this.toastController.create({
      message: "Hello world from toast",
      position: "bottom",
      color: "danger",
      duration: 2000,
      positionAnchor: undefined
    })
    await toast.present()
  }
}
