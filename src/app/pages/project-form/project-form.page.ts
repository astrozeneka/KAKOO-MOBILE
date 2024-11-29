import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonInput, IonIcon } from '@ionic/angular/standalone';
import { TopbarComponent } from 'src/app/components/topbar/topbar.component';
import { UxButtonComponent } from 'src/app/submodules/angular-ux-button/standalone/ux-button.component';
import { BackButtonComponent } from 'src/app/back-button/back-button.component';
import { ChipInputComponent } from 'src/app/components/chip-input/chip-input.component';
import { Candidate, ProjectPortfolioEntity } from 'src/app/models/Candidate';
import { EditAddForm } from 'src/app/utils/edit-add-form';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { ContentService } from 'src/app/services/content.service';
import { displayErrors } from 'src/app/utils/display-errors';
import { catchError, finalize, throwError } from 'rxjs';
import { I18nPipeShortened } from 'src/app/i18n.pipe';
import { catch400Error } from 'src/app/utils/catch400Error';
import { UrlValidator } from 'src/app/submodules/url-validator/url-validator';
import {AlertController} from "@ionic/angular";
import { createDeletePrompt } from 'src/app/utils/delete-prompt';
import{ Location } from '@angular/common';
import { OutlineInputComponent } from 'src/app/components/outline-input/outline-input.component';
import { PastDateValidator, startEndDateValidator } from 'src/app/utils/validators';

interface EditableProjectPortfolioEntity extends ProjectPortfolioEntity{
  skills: string[]
}

@Component({
  selector: 'app-project-form',
  templateUrl: './project-form.page.html',
  styleUrls: ['./project-form.page.scss'],
  standalone: true,
  imports: [IonIcon, IonInput, IonButton, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, TopbarComponent, IonButton, IonInput, UxButtonComponent,
    ReactiveFormsModule, BackButtonComponent, ChipInputComponent, I18nPipeShortened, OutlineInputComponent
  ]
})
export class ProjectFormPage extends EditAddForm<ProjectPortfolioEntity> implements OnInit {
  form:FormGroup = new FormGroup({
    projectTitle: new FormControl('', [Validators.required]),
    projectDescription: new FormControl('', [Validators.required]),
    projectURL: new FormControl('', [UrlValidator]),
    startDate: new FormControl('', [Validators.required, PastDateValidator]),
    endDate: new FormControl('', []),
    skills: new FormControl([], []) // Unused for now
  },
  { validators: startEndDateValidator })
  displayedError:{[key:string]:string|undefined} = {
    projectTitle: undefined,
    projectDescription: undefined,
    projectURL: undefined,
    startDate: undefined,
    endDate: undefined,
    skills: undefined
  }
  protected override propertyAccessor: (c:Candidate) => any[] = (c)=>c.projectPortfolioEntities
  protected override prepareFormData = (pe: ProjectPortfolioEntity) => {
    return {
      ...pe,
      startDate: pe.startDate.split("T")[0],
      endDate: pe.endDate?.split("T")[0]
    }
  }
  protected override extractFormData = (ce: ProjectPortfolioEntity) => {
    return {
      ...ce,
      startDate: new Date(ce.startDate).toISOString(),
      endDate: ce.endDate ? new Date(ce.endDate).toISOString() : undefined,
      skillListEntities: [] // This is not handled in order to reach the project deadline
      /* skillListEntities: (ce as EditableProjectPortfolioEntity).skills.map((s)=>{
        return {
          // id: 8105, // This is a dummy value (will be updated later)
          id: 0,
          name: s
        }
      }) */
    } as ProjectPortfolioEntity
  }

  constructor(
    route: ActivatedRoute,
    translate: TranslateService,
    cdr: ChangeDetectorRef,
    cs: ContentService,
    router: Router,
    private alertController: AlertController,
    private location: Location
  ) { 
    super (route, translate, cdr, cs, router)
  }

  async ngOnInit() {
    await this.initialize()

    // Feature for a better feedback management
    this.form.statusChanges.subscribe((status)=>{
      if (this.form.invalid) {
        this._displayErrors()
      }
    })
  }

  override submit(){
    // Mark form as touched
    this.form.markAllAsTouched()
    if (this.form.invalid){
      this._displayErrors()
      this.cdr.detectChanges()
      return;
    }
    this.formIsLoading = true

    if (this.formMode == 'add'){
      let data = [this.extractFormData(this.form.value)]
      console.log(data)
      // Error: the given id must not be null
      this.cs.post_exp(`/api/v2/self-candidate/${this.candidate.candidateId}/add-project-portfolio`, data, {})
        .pipe(
          catch400Error(this.cs), // Experimental feature
          finalize(()=>{this.formIsLoading = false;})
        )
        .subscribe(async (response:{code: any, type: any, message:string}|any)=>{
          this.cs.requestCandidateDataRefresh()

          this.location.back()
          // this.router.navigate(["/projects"], {replaceUrl: true})
        })
    } else if (this.formMode == 'edit'){
      let data = this.extractFormData(this.form.value)
      this.cs.put_exp(`/api/v2/self-candidate/${this.candidate.candidateId}/update-project-portfolio/${this.entityId}`, data, {})
        .pipe(
          catch400Error(this.cs), // Experimental feature
          finalize(()=>{this.formIsLoading = false;})
        )
        .subscribe(async (response:{code: any, type: any, message:string}|any)=>{
          this.cs.requestCandidateDataRefresh()
          this.location.back()
          // this.router.navigate(["/projects"], {replaceUrl: true})
        })
          

    }
  }

  deleteItem(){
    createDeletePrompt({} as any, this.alertController, this.translate, this.cs)
      .subscribe((response)=>{
        this.deleteIsLoading = true;
        this.cs.delete_exp(`/api/v2/self-candidate/${this.candidate.candidateId}/delete-project-portfolio/${this.entityId}`, {})
          .pipe(
            finalize(()=>{this.deleteIsLoading = false})
          )
          .subscribe(async (response:any)=>{
            this.cs.requestCandidateDataRefresh()
            this.location.back()
            //this.router.navigate(["/projects"], {replaceUrl: true})
          })
      })
  }



  private _displayErrors(){

    // Manually trigger end-date error in case startEndDate validator have error
    if (this.form.errors?.['startEndDate']){
      this.form.controls['endDate'].setErrors({...this.form.controls['endDate'].errors, startEndDate: true}, {emitEvent: false})
    } else {
      const {startEndDate, ...otherErrors} = this.form.controls['endDate'].errors || {}
      this.form.controls['endDate'].setErrors(Object.keys(otherErrors).length ? otherErrors : null, {emitEvent: false})
    }

    displayErrors(this.form, this.displayedError, (v)=>this.translate.instant(v))
    
    this.cdr.detectChanges()
  }

}
