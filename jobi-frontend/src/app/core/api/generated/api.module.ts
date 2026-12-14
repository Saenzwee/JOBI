import { NgModule, ModuleWithProviders, SkipSelf, Optional } from '@angular/core';
import { JobiConfiguration } from './configuration';
import { HttpClient } from '@angular/common/http';


@NgModule({
  imports:      [],
  declarations: [],
  exports:      [],
  providers: []
})
export class JobiApiModule {
    public static forRoot(configurationFactory: () => JobiConfiguration): ModuleWithProviders<JobiApiModule> {
        return {
            ngModule: JobiApiModule,
            providers: [ { provide: JobiConfiguration, useFactory: configurationFactory } ]
        };
    }

    constructor( @Optional() @SkipSelf() parentModule: JobiApiModule,
                 @Optional() http: HttpClient) {
        if (parentModule) {
            throw new Error('JobiApiModule is already loaded. Import in your base AppModule only.');
        }
        if (!http) {
            throw new Error('You need to import the HttpClientModule in your AppModule! \n' +
            'See also https://github.com/angular/angular/issues/20575');
        }
    }
}
