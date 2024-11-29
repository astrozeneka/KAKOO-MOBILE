import { ChangeDetectorRef, Component, Input, OnChanges, OnInit } from '@angular/core';
import { JobEntity } from 'src/app/models/Candidate';
import { ProfileUtilsService } from 'src/app/services/profile-utils.service';
import { IonSpinner } from "@ionic/angular/standalone";
import { I18nPipeShortened } from 'src/app/i18n.pipe';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-job-details-requirements-table',
  templateUrl: './job-details-requirements-table.component.html',
  styleUrls: ['./job-details-requirements-table.component.scss'],
  standalone: true,
  imports: [IonSpinner, I18nPipeShortened]
})
export class JobDetailsRequirementsTableComponent  implements OnInit, OnChanges {
  @Input() jobEntity: JobEntity|null = null as any

  // the language
  lang: "en"|"fr" = "en"

  constructor(
    public pus: ProfileUtilsService,
    public cdr: ChangeDetectorRef,
    public translate: TranslateService
  ) { 
    this.lang = (this.translate.currentLang.includes("fr") ? "fr" : "en") as "en"|"fr"
  }

  ngOnInit() {}

  ngOnChanges() {
    this.cdr.detectChanges()
    console.log(this.jobEntity?.totalExperience)
  }
}
