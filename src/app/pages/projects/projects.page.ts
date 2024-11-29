import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import { FormGroup, FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonIcon } from '@ionic/angular/standalone';
import { TopbarComponent } from 'src/app/components/topbar/topbar.component';
import { BackButtonComponent } from 'src/app/back-button/back-button.component';
import { ExperienceCardComponent } from 'src/app/components/experience-card/experience-card.component';
import { SectionHeadingComponent } from 'src/app/components/section-heading/section-heading.component';
import { CandidateForm } from 'src/app/utils/candidate-form';
import { Candidate, ProjectPortfolioEntity } from 'src/app/models/Candidate';
import { BehaviorSubject, catchError, finalize, Observable, throwError } from 'rxjs';
import { ContentService } from 'src/app/services/content.service';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import {AlertController} from "@ionic/angular";
import { I18nPipeShortened } from 'src/app/i18n.pipe';
import { catch400Error } from 'src/app/utils/catch400Error';
import { createDeletePrompt } from 'src/app/utils/delete-prompt';
import { LDatePipe } from 'src/app/ldate.pipe';
import localeEn from '@angular/common/locales/en';
import localeFr from '@angular/common/locales/fr';
import { SqueezeTextPipe } from 'src/app/squeeze-text.pipe';


interface UXProjectPortfolioEntity extends ProjectPortfolioEntity {
  deleteIsLoadingSubject: BehaviorSubject<boolean>;
  deleteIsLoading$: Observable<boolean>;
  fadeAwaySubject: BehaviorSubject<boolean>;
  fadeAway$: Observable<boolean>;
}

@Component({
  selector: 'app-projects',
  templateUrl: './projects.page.html',
  styleUrls: ['./projects.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, TopbarComponent, BackButtonComponent, IonButton, ExperienceCardComponent, IonIcon,
    SectionHeadingComponent, I18nPipeShortened, LDatePipe, SqueezeTextPipe
  ]
})
export class ProjectsPage extends CandidateForm implements OnInit { // CandidateForm is not needed anymore since ContentService manage the data for us already
  form: FormGroup = new FormGroup({})
  displayErrors: { [key: string]: string | undefined; } = {}
  protected override candidate: Candidate = {} as any;
  candidateProjectEntities: UXProjectPortfolioEntity[] = [];

  postLoadProcessing(){
    this.candidateProjectEntities = this.candidate.projectPortfolioEntities?.map((project: ProjectPortfolioEntity) => {
      let existingEntity = this.candidateProjectEntities?.find((entity) => entity.id === project.id)
      let deleteIsLoadingSubject = existingEntity?.deleteIsLoadingSubject || new BehaviorSubject<boolean>(false);
      let fadeAwaySubject = existingEntity?.fadeAwaySubject || new BehaviorSubject<boolean>(false);
      // (fadeAway$ as any).title = project.projectTitle // For debug use
      return {
        ...project,
        deleteIsLoadingSubject,
        deleteIsLoading$: deleteIsLoadingSubject.asObservable(),
        fadeAwaySubject,
        fadeAway$: fadeAwaySubject.asObservable() 
      }
    })
    this.cdr.detectChanges()
  }

  // Submit button status
  buttonDisabled: boolean = true

  // the language
  lang: "en"|"fr" = "en"

  constructor(
    private cs:ContentService,
    public router:Router,
    private alertController:AlertController,
    public t: TranslateService,
    private cdr:ChangeDetectorRef,
    public translate: TranslateService
  ) { 
    super()
    this.lang = (this.translate.currentLang.includes("fr") ? "fr" : "en") as "en"|"fr"
  }

  ngOnInit() {
    // 1. Load stored data from cache and remote server
    this.cs.registerCandidateDataObserverV2()
      .subscribe(async (candidate: Candidate|null) => {
        this.candidate = candidate!
        this.postLoadProcessing()

        // set the button to disabled if no projects have been added
        this.buttonDisabled = this.candidate.projectPortfolioEntities.length === 0
      })

    // The date language
    registerLocaleData(localeFr);
    registerLocaleData(localeEn);
  }

  async deleteProject(entity: UXProjectPortfolioEntity){
    createDeletePrompt(entity, this.alertController, this.t, this.cs)
      .subscribe(async (response)=>{
        entity.fadeAwaySubject.next(true);
        this.cs.delete_exp(`/api/v2/self-candidate/${this.candidate.candidateId}/delete-project-portfolio/${entity.id}`, {})
        .pipe(
          catch400Error(this.cs), // Experimental feature
          finalize(()=>{entity.deleteIsLoadingSubject.next(false)}))
        .subscribe(async (response)=>{
          this.cs.requestCandidateDataRefresh() // This will fire data to the ngOnInit code
        })
      })
    /*const alert = await this.alertController.create({
      header: this.t.instant('Confirm'),
      message: this.t.instant('Are you sure you want to delete this project?'),
      buttons: [
        {
          text: this.t.instant('Cancel'),
          role: 'cancel',
          cssClass: 'secondary',
          handler: () => {
            console.log('Cancel clicked');
          }
        }, {
          text: this.t.instant('Okay'),
          handler: () => {
            // project.deleteIsLoadingSubject.next(true) -> The fade Away is more friendly
            project.fadeAwaySubject.next(true)
            this.cs.delete_exp(`/api/v2/self-candidate/${this.candidate.candidateId}/delete-project-portfolio/${project.id}`, {})
              .pipe(
                catch400Error(this.cs), // Experimental feature
                finalize(()=>{
                  // project.deleteIsLoadingSubject.next(false) -> The fade Away is more friendly
                })
              )
              .subscribe(async (response)=>{
                // project.fadeAwaySubject.next(true), // this property doesn't work properly
                this.cs.requestCandidateDataRefresh() // This will fire data to the ngOnInit code  
              })
            }
          }
        ]}
      );
    await alert.present();*/
  }

  skip(){
    // Might be subjected to updates later
    this.router.navigate(['/job-preferences'])
  }

  submit(){
    this.router.navigate(['/job-preferences'])
  }
}
