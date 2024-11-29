import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'squeezeText',
  standalone: true
})
export class SqueezeTextPipe implements PipeTransform {

  transform(value: string, len:number=255, ...args: unknown[]): unknown {
    return value.length > len ? value.slice(0, len) + "..." : value;
  }

}
