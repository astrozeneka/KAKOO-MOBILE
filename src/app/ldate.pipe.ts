import { DatePipe } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'lDate',
  standalone: true
})
export class LDatePipe implements PipeTransform {

  transform(date: string, format: string, language: 'fr'|'en', ...args: unknown[]): unknown {
    return DatePipe.prototype.transform(date, format, undefined, language)
  }

}
