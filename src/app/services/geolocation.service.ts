import { Injectable } from '@angular/core';
import StoredData from '../submodules/stored-data/StoredData';
import { BehaviorSubject, catchError, filter, merge, Observable, throwError } from 'rxjs';
import { ContentService } from './content.service';
import { Storage } from '@ionic/storage-angular';

export interface GeolocationData{
  ipVersion: number
  ipAddress: string
  latitude: number
  longitude: number
  countryName: string
  countryCode: string
  timeZone: string
  zipCode: string
  cityName: string
  regionName: string
  isProxy: boolean
  continent: string
  continentCode: string
  currency: Currency
  language: string
  timeZones: string[]
  tlds: string[]
}

export interface Currency {
  code: string
  name: string
}


@Injectable({
  providedIn: 'root'
})
export class GeolocationService {
  data:StoredData<GeolocationData>
  dataSubject:BehaviorSubject<GeolocationData> = new BehaviorSubject<GeolocationData>(null as any)
  data$ = this.dataSubject.asObservable()

  constructor(
    private cs: ContentService,
    private storage: Storage
  ) { 
    this.data = new StoredData<any>('geolocation', this.storage)
  }

  onData(fromCache=true, fromServer=true){
    let additionalEventsSubject = new BehaviorSubject<any>(null)
    let additionalEvents$ = additionalEventsSubject.asObservable()

    // 1. Fire the data from cache
    if(fromCache){
      this.data.get().then(data => {
        this.dataSubject.next(data!)
      })
    }

    // 2. Load from server
    if (fromServer){
      this.cs.get_exp_fullurl(`https://freeipapi.com/api/json`, {})
        .pipe(catchError((error)=>{
          return throwError(()=>error)  
        }))
        .subscribe((data)=>{
          additionalEventsSubject.next(data)
          this.data.set(data)
        })
    }

    //The base URL for the API is https://freeipapi.com
    let output$ = merge(this.data$, additionalEvents$)
    output$ = output$.pipe(filter((data)=>data!=null))
    return output$ as Observable<any>
  }
}
