import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonInput, IonIcon } from '@ionic/angular/standalone';
import { TopbarComponent } from 'src/app/components/topbar/topbar.component';
import { BackButtonComponent } from 'src/app/back-button/back-button.component';
import { UxButtonComponent } from 'src/app/submodules/angular-ux-button/standalone/ux-button.component';
import { EditAddForm } from 'src/app/utils/edit-add-form';
import { ChipInputComponent } from 'src/app/components/chip-input/chip-input.component';
import { ActivatedRoute, Router } from '@angular/router';
import { ContentService } from 'src/app/services/content.service';
import { TranslateService } from '@ngx-translate/core';
import { I18nPipeShortened } from 'src/app/i18n.pipe';
import { displayErrors } from 'src/app/utils/display-errors';
import { catchError, filter, finalize, firstValueFrom, tap, throwError } from 'rxjs';
import { Candidate, WorkExperienceEntity } from 'src/app/models/Candidate';
import { catch400Error } from 'src/app/utils/catch400Error';
import {AlertController} from "@ionic/angular";
import { createDeletePrompt } from 'src/app/utils/delete-prompt';
import { Location } from '@angular/common';
import { OutlineInputComponent } from 'src/app/components/outline-input/outline-input.component';
import { ProfileUtilsService } from 'src/app/services/profile-utils.service';
import { PastDateValidator, startEndDateValidator } from 'src/app/utils/validators';
import { EmploymentType } from 'src/app/models/EmploymentType';
import { WorkType } from 'src/app/models/WorkType';

@Component({
  selector: 'app-work-experience-form',
  templateUrl: './work-experience-form.page.html',
  styleUrls: ['./work-experience-form.page.scss'],
  standalone: true,
  imports: [IonIcon, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, TopbarComponent, ReactiveFormsModule, BackButtonComponent,
    IonButton, IonInput, UxButtonComponent, ChipInputComponent, I18nPipeShortened, OutlineInputComponent
  ]
})
export class WorkExperienceFormPage extends EditAddForm<WorkExperienceEntity> implements OnInit {
  form:FormGroup = new FormGroup({
    companyName: new FormControl('', [Validators.required]),
    jobTitle: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    employmentType: new FormControl('', [Validators.required]),
    workType: new FormControl('', [Validators.required]),
    startDate: new FormControl('', [Validators.required, PastDateValidator]),
    endDate: new FormControl('', []),
    responsibilitiesAndAchievements: new FormControl('', []),
    location: new FormControl('', [Validators.required]),
  },
  { validators: startEndDateValidator })
  displayedError:{[key:string]:string|undefined} = {
    companyName: undefined,
    jobTitle: undefined,
    description: undefined,
    employmentType: undefined,
    workType: undefined,
    startDate: undefined,
    endDate: undefined,
    responsibilitiesAndAchievements: undefined,
    location: undefined,
  }
  protected override propertyAccessor: (c: Candidate) => any[] = (c)=>c.workExperienceEntities
  protected override prepareFormData = (we: WorkExperienceEntity) => {

    // ISSUE. The database store as a "string" value so that the options are object due to translation
    let employmentStr:string = we.employmentType
    let employmentType = this.employmentTypeOptions.find((v)=>v.name == employmentStr || v.name_fr == employmentStr)
    employmentType ??= {id: 0, name: employmentStr, name_fr: employmentStr}

    // ISSUE. The database store as a "string" value so that the options are object due to translation
    let workStr:string = we.workType
    let workType = this.workTypeOptions.find((v)=>v.name == workStr || v.name_fr == workStr)
    workType ??= {id: 0, name: workStr, name_fr: workStr}

    return {
      ...we,
      employmentType,
      workType,
      // Convert startDate to yyyy-mm-dd
      startDate: we.startDate.split("T")[0],
      endDate: we.endDate?.split("T")[0]
    }
  }
  protected override extractFormData = (we: WorkExperienceEntity) => {
    return {
      ...we,
      employmentType: we.employmentType.name,
      workType: we.workType.name,
      startDate: new Date(we.startDate).toISOString(),
      endDate: we.endDate ? new Date(we.endDate).toISOString() : null
    } as WorkExperienceEntity
  }

  // Employment and type options
  employmentTypeOptions:EmploymentType[] = []
  workTypeOptions:WorkType[] = []

  constructor(
    route: ActivatedRoute,
    translate: TranslateService,
    cdr: ChangeDetectorRef,
    cs: ContentService,
    router: Router,
    private alertController: AlertController,
    private location: Location,
    public pus: ProfileUtilsService
  ) {
    super(
      route, translate, cdr, cs, router
    )
  }

  async ngOnInit() {

    // Employment type options (wait for it first)
    await firstValueFrom(this.pus.onEmploymentTypeOptions(true, true)
      .pipe(filter((e:any[])=>e.length > 0), tap((data:EmploymentType[])=>{this.employmentTypeOptions = data})))

    // Work type options
    await firstValueFrom(this.pus.onWorkTypeOptions(true, true)
      .pipe(filter((e:any[])=>e.length > 0), tap((data:WorkType[])=>{this.workTypeOptions = data})))

    // Initialize the form
    await this.initialize() // From the parent class

    // Feature for a better feedback management
    this.form.statusChanges.subscribe((status)=>{
      if (this.form.invalid) {
        this._displayErrors()
      }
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

  override submit(){


    // Mark form as touched
    console.log(this.form.value)
    this.form.markAllAsTouched()
    if (this.form.invalid){
      this._displayErrors()
      return;
    }
    this.formIsLoading = true

    return;

    if (this.formMode == 'add'){ // Not yet tested
      let data = [this.extractFormData(this.form.value)]
      this.cs.post_exp(`/api/v1/self-candidate/${this.candidate.candidateId}/add-work-experience`, data, {})
      .pipe(
        catch400Error(this.cs), // Experimental feature
        finalize(()=>{this.formIsLoading = false;})
      )
      .subscribe(async (response:WorkExperienceEntity[])=>{
        // await this.cs.candidateData.set(response); // Update cached data
        let candidate:Candidate = await this.cs.candidateData.get() as any;
        candidate.workExperienceEntities = candidate.workExperienceEntities.concat(response);
        await this.cs.candidateData.set(candidate);
        this.cs.candidateDataSubject.next(candidate); // Patch the candidate data

        this.location.back()
        // this.router.navigate(["/work-experience"], {replaceUrl: true})
      })
    } else if (this.formMode == 'edit'){
      let data = this.extractFormData(this.form.value)
      // Why use V1 here ??
      this.cs.put_exp(`/api/v1/self-candidate/${this.candidate.candidateId}/update-work-experience/${this.entityId}`, data, {})
      .pipe(
        catch400Error(this.cs), // Experimental feature
        finalize(()=>{this.formIsLoading = false;})
      )
      .subscribe(async (response:WorkExperienceEntity)=>{
        let candidate:Candidate = await this.cs.candidateData.get() as any;
        let index = candidate.workExperienceEntities.findIndex((v)=>v.id == response.id);
        candidate.workExperienceEntities[index] = response;
        await this.cs.candidateData.set(candidate);
        this.cs.candidateDataSubject.next(candidate); // Patch the candidate data

        this.location.back();
        // this.router.navigate(["/work-experience"], {replaceUrl: true})
      })
    }
  }

  deleteItem(){
    createDeletePrompt({} as any, this.alertController, this.translate, this.cs)
      .subscribe((response)=>{
        this.deleteIsLoading = true;
        this.cs.delete_exp(`/api/v1/self-candidate/${this.candidate.candidateId}/delete-work-experience/${this.entityId}`, {})
          .pipe(
            finalize(()=>{this.deleteIsLoading = false})
          )
          .subscribe(async (response:any)=>{
            let candidate:Candidate = await this.cs.candidateData.get() as any;
            candidate.workExperienceEntities = candidate.workExperienceEntities.filter((v)=>v.id != this.entityId);
            await this.cs.candidateData.set(candidate);
            this.cs.candidateDataSubject.next(candidate);

            this.location.back()
            // this.router.navigate(["/work-experience"], {replaceUrl: true})
          })
      })
  }
}
